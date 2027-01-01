"""Where uploaded files are kept: a folder on this computer, or Vercel Blob.

Vercel Blob is used when BLOB_READ_WRITE_TOKEN is set. Nothing else knows where the files are,
except that a browser may send a file straight to Blob, which the folder cannot offer.
"""

import asyncio
import base64
import hashlib
import hmac
import json
import shutil
import time
from pathlib import Path

import anyio
from vercel import blob

from app.core.config import settings
from app.core.errors import FileTooLargeError, NotFoundError

# How long a browser may take to send one file.
UPLOAD_TOKEN_SECONDS = 60 * 60
# A key never gets other content, so browsers may keep the file for a year.
CACHE_SECONDS = 365 * 24 * 60 * 60
CONTENT_TYPES = {"webp": "image/webp", "mp4": "video/mp4", "webm": "video/webm"}


class LocalStorage:
    """Files are stored under a key, for example "products/<product id>/<random id>.webp".

    A key is never reused for other content, so browsers may keep a file for good.
    """

    async def save(self, source: Path, key: str) -> None:
        """Move a finished file into the store."""
        await asyncio.to_thread(self._move, source, settings.media_dir / key)

    async def delete(self, key: str) -> None:
        """Remove a file. Does nothing when it is already gone, so it is safe to repeat."""
        await asyncio.to_thread((settings.media_dir / key).unlink, missing_ok=True)

    def public_url(self, key: str) -> str:
        return f"{settings.media_url.rstrip('/')}/{key}"

    def _move(self, source: Path, target: Path) -> None:
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(source, target)


class BlobStorage:
    """A public Vercel Blob store. The keys are the same as in the folder."""

    def __init__(self, token: str) -> None:
        self.token = token
        # The token is "vercel_blob_rw_<store id>_<secret>".
        self.store_id = token.split("_")[3]

    async def save(self, source: Path, key: str) -> None:
        await blob.put_blob(
            key,
            await anyio.Path(source).read_bytes(),
            access="public",
            content_type=CONTENT_TYPES[key.rsplit(".", 1)[-1]],
            cache_control_max_age=CACHE_SECONDS,
        )

    async def delete(self, key: str) -> None:
        await blob.delete_blob(key)

    def public_url(self, key: str) -> str:
        return f"https://{self.store_id.lower()}.public.blob.vercel-storage.com/{key}"

    def upload_token(self, key: str, content_type: str, max_bytes: int) -> str:
        """Lets a browser store one file of this type and size under this key, and nothing else."""
        rules = {
            "pathname": key,
            "allowedContentTypes": [content_type],
            "maximumSizeInBytes": max_bytes,
            "validUntil": int((time.time() + UPLOAD_TOKEN_SECONDS) * 1000),
            "addRandomSuffix": False,
            "allowOverwrite": False,
        }
        # The same format as generateClientTokenFromReadWriteToken in @vercel/blob.
        payload = base64.b64encode(json.dumps(rules).encode()).decode()
        signature = hmac.new(self.token.encode(), payload.encode(), hashlib.sha256).hexdigest()
        signed = base64.b64encode(f"{signature}.{payload}".encode()).decode()
        return f"vercel_blob_client_{self.store_id}_{signed}"

    async def read_start(self, key: str, length: int) -> bytes:
        start = b""
        try:
            async with blob.stream_blob(key, access="public") as download:
                async for chunk in download:
                    start += chunk
                    if len(start) >= length:
                        break
        except blob.BlobNotFoundError as error:
            raise NotFoundError("The uploaded file was not found. Upload it again.") from error
        return start[:length]

    async def download(self, key: str, target: Path, max_bytes: int) -> None:
        received = 0
        async with (
            blob.stream_blob(key, access="public") as download,
            await anyio.open_file(target, "wb") as file,
        ):
            async for chunk in download:
                received += len(chunk)
                if received > max_bytes:
                    raise FileTooLargeError("The file is too large")
                await file.write(chunk)

    async def copy(self, source: str, key: str) -> None:
        await blob.copy_blob(
            source,
            key,
            access="public",
            content_type=CONTENT_TYPES[key.rsplit(".", 1)[-1]],
            cache_control_max_age=CACHE_SECONDS,
        )


def create_storage() -> LocalStorage | BlobStorage:
    token = settings.blob_read_write_token
    return BlobStorage(token.get_secret_value()) if token else LocalStorage()


storage = create_storage()
