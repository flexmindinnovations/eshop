"""Photos and videos of products, for the admin portal."""

import re
import uuid
from pathlib import Path
from tempfile import TemporaryDirectory

from fastapi import Request
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.catalog.admin_schemas import UploadRequest, UploadTicket
from app.catalog.media_files import (
    IMAGE_TYPES,
    MAX_IMAGE_BYTES,
    MAX_VIDEO_BYTES,
    SIGNATURE_BYTES,
    VIDEO_TYPES,
    find_video_extension,
    match_video_extension,
    process_image,
    receive_file,
)
from app.catalog.models import MediaKind, Product, ProductMedia
from app.catalog.schemas import ProductMediaItem
from app.catalog.service import build_media_items
from app.core.errors import ConflictError, NotFoundError, UnsupportedFileError
from app.core.storage import BlobStorage, storage
from app.outbox.service import add_event

MAX_MEDIA_PER_PRODUCT = 20


def new_key(product_id: uuid.UUID, extension: str) -> str:
    return f"products/{product_id}/{uuid.uuid4()}.{extension}"


async def lock_product(session: AsyncSession, product_id: uuid.UUID) -> None:
    """Make changes to one product's media wait for each other, so that no position is used twice.

    key_share still lets others add variants to the product meanwhile.
    """
    found_id = await session.scalar(
        select(Product.id).where(Product.id == product_id).with_for_update(key_share=True)
    )
    if found_id is None:
        raise NotFoundError("Product not found")


async def load_media(session: AsyncSession, product_id: uuid.UUID) -> list[ProductMedia]:
    result = await session.scalars(
        select(ProductMedia)
        .where(ProductMedia.product_id == product_id)
        .order_by(ProductMedia.position)
    )
    return list(result)


async def get_media(session: AsyncSession, media_id: uuid.UUID) -> ProductMedia:
    media = await session.get(ProductMedia, media_id)
    if media is None:
        raise NotFoundError("This photo or video no longer exists")
    return media


def add_files_deleted_event(session: AsyncSession, media_id: uuid.UUID, keys: list[str]) -> None:
    """The worker deletes the files, only after the change that stops using them is saved."""
    add_event(session, "media.deleted", "product_media", media_id, {"keys": keys})


async def delete_files(keys: list[str]) -> None:
    for key in keys:
        await storage.delete(key)


async def add_media(session: AsyncSession, media: ProductMedia) -> ProductMediaItem:
    """Save a new photo or video as the product's last one."""
    await lock_product(session, media.product_id)
    count, last_position = (
        await session.execute(
            select(func.count(), func.max(ProductMedia.position)).where(
                ProductMedia.product_id == media.product_id
            )
        )
    ).one()
    if count >= MAX_MEDIA_PER_PRODUCT:
        raise ConflictError(f"A product can have up to {MAX_MEDIA_PER_PRODUCT} photos and videos")

    media.position = 0 if last_position is None else last_position + 1
    session.add(media)
    await session.commit()
    return build_media_items([media])[0]


async def add_saved_media(
    session: AsyncSession, media: ProductMedia, keys: list[str]
) -> ProductMediaItem:
    """Add media whose files are stored already. They are removed again if that fails."""
    try:
        return await add_media(session, media)
    except Exception:
        await delete_files(keys)
        raise


async def add_image_file(
    session: AsyncSession, product_id: uuid.UUID, upload: Path
) -> ProductMediaItem:
    file_key = new_key(product_id, "webp")
    thumbnail_key = new_key(product_id, "webp")
    with TemporaryDirectory() as folder:
        large = Path(folder, "large.webp")
        thumbnail = Path(folder, "thumbnail.webp")
        await process_image(upload, large, thumbnail)
        await storage.save(large, file_key)
        await storage.save(thumbnail, thumbnail_key)

    media = ProductMedia(
        product_id=product_id,
        kind=MediaKind.IMAGE,
        file_key=file_key,
        thumbnail_key=thumbnail_key,
    )
    return await add_saved_media(session, media, [file_key, thumbnail_key])


async def add_image(
    session: AsyncSession, product_id: uuid.UUID, request: Request
) -> ProductMediaItem:
    # The database is not used until the file is here, so a slow upload does not hold a connection.
    with TemporaryDirectory() as folder:
        upload = Path(folder, "upload")
        await receive_file(request, upload, MAX_IMAGE_BYTES)
        return await add_image_file(session, product_id, upload)


async def add_video(
    session: AsyncSession, product_id: uuid.UUID, request: Request
) -> ProductMediaItem:
    with TemporaryDirectory() as folder:
        upload = Path(folder, "upload")
        await receive_file(request, upload, MAX_VIDEO_BYTES)
        extension = await find_video_extension(upload)
        file_key = new_key(product_id, extension)
        await storage.save(upload, file_key)

    media = ProductMedia(product_id=product_id, kind=MediaKind.VIDEO, file_key=file_key)
    return await add_saved_media(session, media, [file_key])


async def start_upload(
    session: AsyncSession, product_id: uuid.UUID, data: UploadRequest
) -> UploadTicket:
    """Where the browser may send one file. Empty when the file has to come through the API."""
    if await session.get(Product, product_id) is None:
        raise NotFoundError("Product not found")
    if not isinstance(storage, BlobStorage):
        return UploadTicket(pathname=None, token=None)

    is_image = data.content_type in IMAGE_TYPES
    if not is_image and data.content_type not in VIDEO_TYPES:
        raise UnsupportedFileError("Use a JPEG, PNG, WebP or AVIF photo, or an MP4 or WebM video")
    pathname = f"incoming/{product_id}/{uuid.uuid4()}"
    max_bytes = MAX_IMAGE_BYTES if is_image else MAX_VIDEO_BYTES
    token = storage.upload_token(pathname, data.content_type, max_bytes)
    return UploadTicket(pathname=pathname, token=token)


async def finish_upload(
    session: AsyncSession, product_id: uuid.UUID, pathname: str
) -> ProductMediaItem:
    """Check a file that the browser sent to the store, and add it to the product."""
    # Only a name that start_upload made for this product, never another stored file.
    own_upload = re.fullmatch(rf"incoming/{product_id}/[0-9a-f-]{{36}}", pathname)
    if not isinstance(storage, BlobStorage) or own_upload is None:
        raise NotFoundError("The uploaded file was not found. Upload it again.")

    extension = match_video_extension(await storage.read_start(pathname, SIGNATURE_BYTES))
    try:
        # What the file really is decides. The browser's content type is only a claim.
        if extension is None:
            with TemporaryDirectory() as folder:
                upload = Path(folder, "upload")
                await storage.download(pathname, upload, MAX_IMAGE_BYTES)
                return await add_image_file(session, product_id, upload)

        # A video is copied inside the store, so it is never downloaded here.
        file_key = new_key(product_id, extension)
        await storage.copy(pathname, file_key)
        media = ProductMedia(product_id=product_id, kind=MediaKind.VIDEO, file_key=file_key)
        return await add_saved_media(session, media, [file_key])
    finally:
        await storage.delete(pathname)


async def set_poster(
    session: AsyncSession, media_id: uuid.UUID, request: Request
) -> ProductMediaItem:
    """Set the still picture that stands for a video until it plays."""
    media = await get_media(session, media_id)
    if media.kind != MediaKind.VIDEO:
        raise ConflictError("Only a video has a poster")

    thumbnail_key = new_key(media.product_id, "webp")
    with TemporaryDirectory() as folder:
        upload = Path(folder, "upload")
        large = Path(folder, "large.webp")
        thumbnail = Path(folder, "thumbnail.webp")
        await receive_file(request, upload, MAX_IMAGE_BYTES)
        # A poster needs only the small size.
        await process_image(upload, large, thumbnail)
        await storage.save(thumbnail, thumbnail_key)

    try:
        old_key = media.thumbnail_key
        media.thumbnail_key = thumbnail_key
        if old_key is not None:
            add_files_deleted_event(session, media.id, [old_key])
        await session.commit()
    except Exception:
        await delete_files([thumbnail_key])
        raise
    return build_media_items([media])[0]


async def update_media(
    session: AsyncSession, media_id: uuid.UUID, alt_text: str
) -> ProductMediaItem:
    media = await get_media(session, media_id)
    media.alt_text = alt_text
    await session.commit()
    return build_media_items([media])[0]


async def reorder_media(
    session: AsyncSession, product_id: uuid.UUID, media_ids: list[uuid.UUID]
) -> list[ProductMediaItem]:
    await lock_product(session, product_id)
    media = await load_media(session, product_id)
    media_by_id = {item.id: item for item in media}
    # Also refuses an id that is listed twice.
    if sorted(media_ids) != sorted(media_by_id):
        raise ConflictError("The photos and videos have changed. Reload the page and try again.")

    ordered = [media_by_id[media_id] for media_id in media_ids]
    for position, item in enumerate(ordered):
        item.position = position
    await session.commit()
    return build_media_items(ordered)


async def delete_media(session: AsyncSession, media_id: uuid.UUID) -> None:
    media = await get_media(session, media_id)
    keys = [media.file_key]
    if media.thumbnail_key is not None:
        keys.append(media.thumbnail_key)
    add_files_deleted_event(session, media.id, keys)
    await session.delete(media)
    await session.commit()
