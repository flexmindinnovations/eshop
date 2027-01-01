"""Tests for uploads that a browser sends straight to Vercel Blob. No test calls Vercel."""

# The imported fixtures are used by naming them as parameters, which ruff reads as redefining.
# The fake store may block, because it only serves one test at a time.
# ruff: noqa: F811, ASYNC240

import base64
import hashlib
import hmac
import json
import uuid
from pathlib import Path

import pytest
from httpx2 import AsyncClient

from app.catalog import media_service
from app.catalog import service as catalog_service
from app.core.errors import NotFoundError
from app.core.storage import BlobStorage
from tests.test_media import MP4, client, media_dir, picture, product_id  # noqa: F401

pytestmark = pytest.mark.anyio

TOKEN = "vercel_blob_rw_AbC123_secret"


class MemoryStorage(BlobStorage):
    """A Blob store in a dictionary."""

    def __init__(self) -> None:
        super().__init__(TOKEN)
        self.files: dict[str, bytes] = {}

    async def save(self, source: Path, key: str) -> None:
        self.files[key] = source.read_bytes()

    async def delete(self, key: str) -> None:
        self.files.pop(key, None)

    async def read_start(self, key: str, length: int) -> bytes:
        if key not in self.files:
            raise NotFoundError("The uploaded file was not found. Upload it again.")
        return self.files[key][:length]

    async def download(self, key: str, target: Path, max_bytes: int) -> None:
        target.write_bytes(self.files[key])

    async def copy(self, source: str, key: str) -> None:
        self.files[key] = self.files[source]


@pytest.fixture
def store(monkeypatch: pytest.MonkeyPatch) -> MemoryStorage:
    memory = MemoryStorage()
    monkeypatch.setattr(media_service, "storage", memory)
    monkeypatch.setattr(catalog_service, "storage", memory)
    return memory


async def start(client: AsyncClient, product: uuid.UUID, content_type: str):
    return await client.post(
        f"/admin/products/{product}/uploads", json={"content_type": content_type}
    )


async def finish(client: AsyncClient, product: uuid.UUID, pathname: str):
    return await client.post(
        f"/admin/products/{product}/uploads/finish", json={"pathname": pathname}
    )


async def test_the_folder_takes_files_through_the_api(client, product_id):
    response = await start(client, product_id, "image/png")

    assert response.json() == {"pathname": None, "token": None}


async def test_the_token_allows_only_this_one_file(client, product_id, store):
    ticket = (await start(client, product_id, "video/mp4")).json()

    prefix = "vercel_blob_client_AbC123_"
    assert ticket["token"].startswith(prefix)
    signature, payload = base64.b64decode(ticket["token"][len(prefix) :]).decode().split(".")
    assert signature == hmac.new(TOKEN.encode(), payload.encode(), hashlib.sha256).hexdigest()
    rules = json.loads(base64.b64decode(payload))
    assert rules["pathname"] == ticket["pathname"]
    assert rules["allowedContentTypes"] == ["video/mp4"]
    assert rules["maximumSizeInBytes"] == 200 * 1024 * 1024
    assert rules["allowOverwrite"] is False


async def test_other_types_get_no_token(client, product_id, store):
    assert (await start(client, product_id, "text/html")).status_code == 415


async def test_a_photo_is_converted_and_the_upload_removed(client, product_id, store):
    pathname = (await start(client, product_id, "image/jpeg")).json()["pathname"]
    store.files[pathname] = picture()

    response = await finish(client, product_id, pathname)

    assert response.status_code == 201
    assert response.json()["url"].startswith("https://abc123.public.blob.vercel-storage.com/")
    assert len(store.files) == 2
    assert pathname not in store.files


async def test_a_video_is_kept_as_it_is(client, product_id, store):
    pathname = (await start(client, product_id, "video/mp4")).json()["pathname"]
    store.files[pathname] = MP4

    response = await finish(client, product_id, pathname)

    assert response.json()["kind"] == "VIDEO"
    assert list(store.files.values()) == [MP4]
    assert pathname not in store.files


async def test_a_file_that_is_neither_is_refused_and_removed(client, product_id, store):
    pathname = (await start(client, product_id, "image/png")).json()["pathname"]
    store.files[pathname] = b"<script>alert(1)</script>"

    response = await finish(client, product_id, pathname)

    assert response.status_code == 415
    assert store.files == {}


async def test_only_this_products_uploads_can_be_finished(client, product_id, store):
    other = f"incoming/{uuid.uuid4()}/{uuid.uuid4()}"
    stored = f"products/{product_id}/{uuid.uuid4()}.mp4"
    store.files = {other: MP4, stored: MP4}

    for pathname in (other, stored):
        assert (await finish(client, product_id, pathname)).status_code == 404
    assert set(store.files) == {other, stored}
