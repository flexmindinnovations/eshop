"""Tests for product photos and videos: upload checks, order, deletion and what shoppers see."""

import io
import uuid
from collections.abc import AsyncIterator
from pathlib import Path

import pytest
from httpx2 import ASGITransport, AsyncClient
from PIL import Image
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.dependencies import require_staff
from app.auth.schemas import StaffUser
from app.catalog import media_files, media_service
from app.catalog.models import Category, InventoryItem, Product, ProductStatus, ProductVariant
from app.core.config import settings
from app.core.database import get_session
from app.main import app
from app.outbox.handlers import on_media_deleted
from app.outbox.models import OutboxEvent
from app.users.models import UserRole

pytestmark = pytest.mark.anyio

MP4 = b"\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom" + b"video" * 100
WEBM = b"\x1a\x45\xdf\xa3\x9fB\x86\x81\x01B\xf7\x81\x01B\x82\x84webm" + b"video" * 100
QUICKTIME = b"\x00\x00\x00\x14ftypqt  \x00\x00\x00\x00qt  " + b"video" * 100
ORIENTATION_TAG = 0x0112
CAMERA_MAKER_TAG = 0x010F


@pytest.fixture(autouse=True)
def media_dir(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.setattr(settings, "media_dir", tmp_path)
    monkeypatch.setattr(settings, "media_url", "http://test/media")
    return tmp_path


def sign_in(role: UserRole) -> None:
    app.dependency_overrides[require_staff] = lambda: StaffUser(name="Test", role=role)


@pytest.fixture
async def client(session: AsyncSession) -> AsyncIterator[AsyncClient]:
    app.dependency_overrides[get_session] = lambda: session
    sign_in(UserRole.ADMIN)
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client
    app.dependency_overrides.clear()


@pytest.fixture
async def product_id(session: AsyncSession) -> uuid.UUID:
    product = Product(
        category=Category(name="Shirts", slug="shirts"),
        name="Shirt",
        slug="shirt",
        brand="Test",
        status=ProductStatus.ACTIVE,
        variants=[
            ProductVariant(
                sku="SHIRT-M",
                name="M",
                options={"Size": "M"},
                price_paise=149900,
                inventory_item=InventoryItem(quantity_on_hand=5),
            )
        ],
    )
    session.add(product)
    await session.commit()
    session.expunge_all()
    return product.id


def picture(
    file_format: str = "JPEG", size: tuple[int, int] = (2400, 1200), mode: str = "RGB", **options
) -> bytes:
    file = io.BytesIO()
    Image.new(mode, size).save(file, file_format, **options)
    return file.getvalue()


async def upload_image(client: AsyncClient, product_id: uuid.UUID, content: bytes) -> dict:
    response = await client.post(f"/admin/products/{product_id}/images", content=content)
    assert response.status_code == 201, response.text
    return response.json()


def stored_files(media_dir: Path) -> list[Path]:
    return [path for path in media_dir.rglob("*") if path.is_file()]


async def test_photo_is_stored_in_two_sizes_without_hidden_data(
    client: AsyncClient, product_id: uuid.UUID
) -> None:
    exif = Image.Exif()
    exif[ORIENTATION_TAG] = 6  # Turned by 90 degrees
    exif[CAMERA_MAKER_TAG] = "Phone"
    item = await upload_image(client, product_id, picture(exif=exif))

    assert item["kind"] == "IMAGE"
    for url, size in [(item["url"], (800, 1600)), (item["thumbnail_url"], (320, 640))]:
        response = await client.get(url)
        assert response.headers["content-type"] == "image/webp"
        assert response.headers["x-content-type-options"] == "nosniff"
        stored = Image.open(io.BytesIO(response.content))
        assert stored.size == size
        assert not stored.getexif()


@pytest.mark.parametrize(
    ("file_format", "mode"),
    [
        ("PNG", "RGBA"),
        ("PNG", "P"),
        ("PNG", "L"),
        ("WEBP", "RGB"),
        ("AVIF", "RGB"),
        ("JPEG", "CMYK"),
    ],
)
async def test_photo_formats(
    client: AsyncClient, product_id: uuid.UUID, file_format: str, mode: str
) -> None:
    item = await upload_image(client, product_id, picture(file_format, (300, 200), mode))
    stored = Image.open(io.BytesIO((await client.get(item["url"])).content))
    # A small picture is not enlarged.
    assert stored.size == (300, 200)


@pytest.mark.parametrize(
    "content",
    [b"", b"<svg onload='alert(1)'/>", picture("GIF", (10, 10)), picture()[:3000], MP4],
    ids=["empty", "svg", "gif", "cut off", "video"],
)
async def test_files_that_are_not_photos_are_refused(
    client: AsyncClient, product_id: uuid.UUID, media_dir: Path, content: bytes
) -> None:
    response = await client.post(f"/admin/products/{product_id}/images", content=content)
    assert response.status_code == 415
    assert stored_files(media_dir) == []


async def test_photo_with_too_many_pixels_is_refused(
    client: AsyncClient, product_id: uuid.UUID, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(media_files, "MAX_IMAGE_PIXELS", 99)
    response = await client.post(
        f"/admin/products/{product_id}/images", content=picture(size=(10, 10))
    )
    assert response.status_code == 415


async def test_large_file_is_refused_even_without_a_declared_size(
    client: AsyncClient, product_id: uuid.UUID, media_dir: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(media_service, "MAX_VIDEO_BYTES", 100)

    async def chunks() -> AsyncIterator[bytes]:
        yield MP4[:60]
        yield MP4[60:]

    for content in (MP4, chunks()):
        response = await client.post(f"/admin/products/{product_id}/videos", content=content)
        assert response.status_code == 413
    assert stored_files(media_dir) == []


@pytest.mark.parametrize(("content", "extension"), [(MP4, "mp4"), (WEBM, "webm")])
async def test_video_can_be_played_in_parts(
    client: AsyncClient, product_id: uuid.UUID, content: bytes, extension: str
) -> None:
    response = await client.post(f"/admin/products/{product_id}/videos", content=content)
    assert response.status_code == 201
    item = response.json()
    assert item["kind"] == "VIDEO"
    assert item["thumbnail_url"] is None

    part = await client.get(item["url"], headers={"Range": "bytes=4-7"})
    assert part.status_code == 206
    assert part.content == content[4:8]
    assert part.headers["content-type"] == f"video/{extension}"


@pytest.mark.parametrize("content", [b"", QUICKTIME, picture()], ids=["empty", "mov", "photo"])
async def test_files_that_are_not_web_videos_are_refused(
    client: AsyncClient, product_id: uuid.UUID, media_dir: Path, content: bytes
) -> None:
    response = await client.post(f"/admin/products/{product_id}/videos", content=content)
    assert response.status_code == 415
    assert stored_files(media_dir) == []


async def test_poster_can_be_set_and_replaced_on_videos_only(
    client: AsyncClient, session: AsyncSession, product_id: uuid.UUID
) -> None:
    video = (await client.post(f"/admin/products/{product_id}/videos", content=MP4)).json()
    first = await client.put(f"/admin/media/{video['id']}/poster", content=picture())
    second = await client.put(f"/admin/media/{video['id']}/poster", content=picture())
    assert first.status_code == second.status_code == 200
    assert second.json()["thumbnail_url"] not in (None, first.json()["thumbnail_url"])
    assert len(list(await session.scalars(select(OutboxEvent)))) == 1

    image = await upload_image(client, product_id, picture())
    refused = await client.put(f"/admin/media/{image['id']}/poster", content=picture())
    assert refused.status_code == 409


async def test_shoppers_see_the_media_in_the_chosen_order(
    client: AsyncClient, product_id: uuid.UUID
) -> None:
    video = (await client.post(f"/admin/products/{product_id}/videos", content=MP4)).json()
    first = await upload_image(client, product_id, picture())
    second = await upload_image(client, product_id, picture())
    await client.put(f"/admin/media/{second['id']}", json={"alt_text": "  Shirt from the back "})

    order = [video["id"], second["id"], first["id"]]
    response = await client.put(f"/admin/products/{product_id}/media/order", json={"ids": order})
    assert [item["id"] for item in response.json()] == order

    detail = (await client.get("/catalog/products/shirt")).json()
    assert [item["id"] for item in detail["media"]] == order
    assert detail["media"][1]["alt_text"] == "Shirt from the back"

    # The video has no still picture, so lists show the first photo.
    card = (await client.get("/catalog/products")).json()["items"][0]
    variant_id = detail["variants"][0]["id"]
    line = (await client.get("/catalog/variants", params={"id": variant_id})).json()[0]
    row = (await client.get("/admin/products")).json()["items"][0]
    for item in (card, line, row):
        assert item["image_url"] == second["thumbnail_url"]


async def test_an_outdated_order_is_refused(client: AsyncClient, product_id: uuid.UUID) -> None:
    first = await upload_image(client, product_id, picture())
    second = await upload_image(client, product_id, picture())
    for ids in (
        [first["id"]],
        [first["id"], first["id"]],
        [first["id"], second["id"], str(uuid.uuid4())],
    ):
        response = await client.put(f"/admin/products/{product_id}/media/order", json={"ids": ids})
        assert response.status_code == 409


async def test_deleting_removes_the_files_later(
    client: AsyncClient, session: AsyncSession, product_id: uuid.UUID, media_dir: Path
) -> None:
    item = await upload_image(client, product_id, picture())
    assert (await client.delete(f"/admin/media/{item['id']}")).status_code == 204
    assert (await client.delete(f"/admin/media/{item['id']}")).status_code == 404
    assert (await client.get(f"/admin/products/{product_id}")).json()["media"] == []
    assert len(stored_files(media_dir)) == 2

    event = await session.scalar(select(OutboxEvent))
    assert event.event_type == "media.deleted"
    # An event can be delivered twice.
    await on_media_deleted(session, None, event)
    await on_media_deleted(session, None, event)
    assert stored_files(media_dir) == []


async def test_no_files_are_left_when_the_product_is_full_or_missing(
    client: AsyncClient,
    product_id: uuid.UUID,
    media_dir: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(media_service, "MAX_MEDIA_PER_PRODUCT", 0)
    full = await client.post(f"/admin/products/{product_id}/images", content=picture())
    missing = await client.post(f"/admin/products/{uuid.uuid4()}/videos", content=MP4)
    assert (full.status_code, missing.status_code) == (409, 404)
    assert stored_files(media_dir) == []


async def test_staff_cannot_change_media(client: AsyncClient, product_id: uuid.UUID) -> None:
    item = await upload_image(client, product_id, picture())
    sign_in(UserRole.STAFF)
    responses = [
        await client.post(f"/admin/products/{product_id}/images", content=picture()),
        await client.post(f"/admin/products/{product_id}/videos", content=MP4),
        await client.put(f"/admin/products/{product_id}/media/order", json={"ids": [item["id"]]}),
        await client.put(f"/admin/media/{item['id']}", json={"alt_text": "Shirt"}),
        await client.put(f"/admin/media/{item['id']}/poster", content=picture()),
        await client.delete(f"/admin/media/{item['id']}"),
    ]
    assert {response.status_code for response in responses} == {403}


@pytest.mark.parametrize(
    "path",
    [
        f"products/{uuid.uuid4()}/{uuid.uuid4()}.webp",
        f"products/{uuid.uuid4()}/{uuid.uuid4()}.html",
        "products/..%2f..%2f.env",
        "../.env",
    ],
)
async def test_only_uploaded_files_are_served(client: AsyncClient, path: str) -> None:
    assert (await client.get(f"/media/{path}")).status_code in (404, 422)
