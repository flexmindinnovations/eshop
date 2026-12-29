"""Where uploaded files are kept. Today that is a folder on this computer.

To move to a cloud store such as S3 or Cloudflare R2, write a class with the same three methods
and create it at the bottom of this file. Nothing else knows where the files are.
"""

import asyncio
import shutil
from pathlib import Path

from app.core.config import settings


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


storage = LocalStorage()
