"""Receives uploaded files and checks what they really are.

The file name and content type that a browser sends are only claims, so neither is used.
"""

import asyncio
from pathlib import Path

import anyio
from fastapi import Request
from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.errors import FileTooLargeError, UnsupportedFileError

MEGABYTE = 1024 * 1024
MAX_IMAGE_BYTES = 20 * MEGABYTE
MAX_VIDEO_BYTES = 200 * MEGABYTE
# Enough for a 50 megapixel phone. A small file can unpack to a huge picture and use up the memory.
MAX_IMAGE_PIXELS = 51_000_000

IMAGE_FORMATS = ["JPEG", "PNG", "WEBP", "AVIF"]
IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"]
VIDEO_TYPES = ["video/mp4", "video/webm"]
# As many first bytes as it takes to tell what a video is.
SIGNATURE_BYTES = 64
# The longest side in pixels.
LARGE_SIZE = 1600
THUMBNAIL_SIZE = 640
WEBP_QUALITY = 82


async def receive_file(request: Request, target: Path, max_bytes: int) -> None:
    """Write the request body to a file piece by piece, so a large video never fills the memory."""
    too_large = FileTooLargeError(f"The file is larger than {max_bytes // MEGABYTE} MB")

    # Refuse early when the browser says how much is coming. The count below is the real check.
    declared_size = request.headers.get("content-length", "")
    if declared_size.isdecimal() and int(declared_size) > max_bytes:
        raise too_large

    received = 0
    async with await anyio.open_file(target, "wb") as file:
        async for chunk in request.stream():
            received += len(chunk)
            if received > max_bytes:
                raise too_large
            await file.write(chunk)


def convert_image(source: Path, large_target: Path, thumbnail_target: Path) -> None:
    """Save the picture as WebP in two sizes. Raises UnsupportedFileError when it is not a picture.

    Drawing it again also drops hidden data, such as the place where a phone took the photo.
    """
    try:
        # Opening reads only the header, so the size check comes before the unpacking.
        with Image.open(source, formats=IMAGE_FORMATS) as original:
            if original.width * original.height > MAX_IMAGE_PIXELS:
                raise UnsupportedFileError("The picture has more than 50 megapixels")

            original.thumbnail((LARGE_SIZE, LARGE_SIZE))
            # Phones store a turned photo with a note on how to turn it back.
            picture = ImageOps.exif_transpose(original)
    except UnsupportedFileError:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError) as error:
        raise UnsupportedFileError("Use a JPEG, PNG, WebP or AVIF picture") from error
    except (OSError, SyntaxError, ValueError) as error:
        raise UnsupportedFileError("The picture is damaged and cannot be read") from error

    # The colour profile keeps colours right, but only fits the picture's own colour mode.
    colour_profile = picture.info.get("icc_profile") if picture.mode in ("RGB", "RGBA") else None
    picture = picture.convert("RGBA" if picture.has_transparency_data else "RGB")

    picture.save(large_target, "WEBP", quality=WEBP_QUALITY, icc_profile=colour_profile, exif=b"")
    picture.thumbnail((THUMBNAIL_SIZE, THUMBNAIL_SIZE))
    picture.save(
        thumbnail_target, "WEBP", quality=WEBP_QUALITY, icc_profile=colour_profile, exif=b""
    )


async def process_image(source: Path, large_target: Path, thumbnail_target: Path) -> None:
    # In a thread, because it can take a second and would hold up every other request.
    await asyncio.to_thread(convert_image, source, large_target, thumbnail_target)


def match_video_extension(start: bytes) -> str | None:
    """ "mp4" or "webm", from the first bytes of a file. None for any other file."""
    # MP4 names its brand after "ftyp". The brands left out here are QuickTime, and pictures.
    if start[4:8] == b"ftyp" and start[8:12] not in (b"qt  ", b"avif", b"avis", b"heic", b"mif1"):
        return "mp4"
    if start.startswith(b"\x1a\x45\xdf\xa3") and b"webm" in start:
        return "webm"
    return None


async def find_video_extension(path: Path) -> str:
    """The extension of a video file. Other files are refused."""
    async with await anyio.open_file(path, "rb") as file:
        extension = match_video_extension(await file.read(SIGNATURE_BYTES))
    if extension is None:
        raise UnsupportedFileError("Use an MP4 or WebM video")
    return extension
