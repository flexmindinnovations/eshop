"""Admin endpoints for the photos and videos of products. Only an admin can change them.

An upload is the plain file as the request body, one file per request. The API can then stop
reading as soon as a file is too large, and the portal can show the progress of each file.
"""

import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.dependencies import require_admin
from app.catalog import media_service
from app.catalog.admin_schemas import (
    FinishUpload,
    MediaInput,
    MediaOrder,
    UploadRequest,
    UploadTicket,
)
from app.catalog.schemas import ProductMediaItem
from app.core.database import get_session

router = APIRouter(dependencies=[Depends(require_admin)])

SessionDependency = Annotated[AsyncSession, Depends(get_session)]

NOT_FOUND = {status.HTTP_404_NOT_FOUND: {"description": "Not found"}}
CONFLICT = {status.HTTP_409_CONFLICT: {"description": "The change does not fit the current data"}}
FILE_REFUSED = {
    status.HTTP_413_CONTENT_TOO_LARGE: {"description": "The file is too large"},
    status.HTTP_415_UNSUPPORTED_MEDIA_TYPE: {"description": "Not a supported file"},
}

# FastAPI cannot see a body that the service reads itself, so it is described here.
FILE_BODY: dict[str, Any] = {
    "requestBody": {
        "required": True,
        "content": {"application/octet-stream": {"schema": {"type": "string", "format": "binary"}}},
    }
}


@router.post(
    "/products/{product_id}/images",
    operation_id="adminUploadImage",
    status_code=status.HTTP_201_CREATED,
    responses=NOT_FOUND | CONFLICT | FILE_REFUSED,
    openapi_extra=FILE_BODY,
)
async def upload_image(
    product_id: uuid.UUID, request: Request, session: SessionDependency
) -> ProductMediaItem:
    """Add a JPEG, PNG, WebP or AVIF photo of up to 20 MB, after the existing ones."""
    return await media_service.add_image(session, product_id, request)


@router.post(
    "/products/{product_id}/videos",
    operation_id="adminUploadVideo",
    status_code=status.HTTP_201_CREATED,
    responses=NOT_FOUND | CONFLICT | FILE_REFUSED,
    openapi_extra=FILE_BODY,
)
async def upload_video(
    product_id: uuid.UUID, request: Request, session: SessionDependency
) -> ProductMediaItem:
    """Add an MP4 or WebM video of up to 200 MB, after the existing ones."""
    return await media_service.add_video(session, product_id, request)


@router.post(
    "/products/{product_id}/uploads",
    operation_id="adminStartUpload",
    responses=NOT_FOUND | FILE_REFUSED,
)
async def start_upload(
    product_id: uuid.UUID, data: UploadRequest, session: SessionDependency
) -> UploadTicket:
    """Ask where to send a file. With cloud storage the browser sends it there directly."""
    return await media_service.start_upload(session, product_id, data)


@router.post(
    "/products/{product_id}/uploads/finish",
    operation_id="adminFinishUpload",
    status_code=status.HTTP_201_CREATED,
    responses=NOT_FOUND | CONFLICT | FILE_REFUSED,
)
async def finish_upload(
    product_id: uuid.UUID, data: FinishUpload, session: SessionDependency
) -> ProductMediaItem:
    """Add a file that was sent to cloud storage, after the existing ones."""
    return await media_service.finish_upload(session, product_id, data.pathname)


@router.put(
    "/products/{product_id}/media/order",
    operation_id="adminReorderMedia",
    responses=NOT_FOUND | CONFLICT,
)
async def reorder_media(
    product_id: uuid.UUID, data: MediaOrder, session: SessionDependency
) -> list[ProductMediaItem]:
    """The first one becomes the product's main picture."""
    return await media_service.reorder_media(session, product_id, data.ids)


@router.put(
    "/media/{media_id}/poster",
    operation_id="adminSetVideoPoster",
    responses=NOT_FOUND | CONFLICT | FILE_REFUSED,
    openapi_extra=FILE_BODY,
)
async def set_poster(
    media_id: uuid.UUID, request: Request, session: SessionDependency
) -> ProductMediaItem:
    """Set the still picture of a video. The admin portal takes it from the video itself."""
    return await media_service.set_poster(session, media_id, request)


@router.put("/media/{media_id}", operation_id="adminUpdateMedia", responses=NOT_FOUND)
async def update_media(
    media_id: uuid.UUID, data: MediaInput, session: SessionDependency
) -> ProductMediaItem:
    return await media_service.update_media(session, media_id, data.alt_text)


@router.delete(
    "/media/{media_id}",
    operation_id="adminDeleteMedia",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=NOT_FOUND,
)
async def delete_media(media_id: uuid.UUID, session: SessionDependency) -> None:
    await media_service.delete_media(session, media_id)
