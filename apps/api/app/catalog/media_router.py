"""Serves uploaded files while they are kept in a folder. A cloud store would serve them itself."""

import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException, Path, status
from fastapi.responses import FileResponse

from app.core.config import settings

router = APIRouter(prefix="/media", include_in_schema=False)

CONTENT_TYPES = {"webp": "image/webp", "mp4": "video/mp4", "webm": "video/webm"}


@router.get("/products/{product_id}/{file_id}.{extension}")
async def get_product_file(
    # Only ids and these three extensions, so an address can never point outside the folder.
    product_id: uuid.UUID,
    file_id: uuid.UUID,
    extension: Annotated[str, Path(pattern="^(webp|mp4|webm)$")],
) -> FileResponse:
    """A photo or video. Answers range requests, which browsers need to seek in a video."""
    path = settings.media_dir / "products" / str(product_id) / f"{file_id}.{extension}"
    if not path.is_file():
        raise HTTPException(status.HTTP_404_NOT_FOUND, "File not found")
    return FileResponse(
        path,
        media_type=CONTENT_TYPES[extension],
        headers={
            # A key never gets other content, so browsers can keep the file.
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
        },
    )
