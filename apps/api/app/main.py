"""FastAPI entry point. Each domain folder adds its own router here."""

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.admin import router as admin_router
from app.auth.router import router as auth_router
from app.catalog.media_router import router as media_router
from app.catalog.router import router as catalog_router
from app.checkout.router import router as checkout_router
from app.core.config import settings
from app.core.errors import (
    ConflictError,
    FileTooLargeError,
    NotFoundError,
    NotSignedInError,
    TooManyAttemptsError,
    UnsupportedFileError,
    WeakPasswordError,
)
from app.core.path_prefix import StripPathPrefix
from app.delivery.router import router as delivery_router
from app.health.router import router as health_router
from app.pages.router import router as pages_router
from app.payments.router import router as payments_router
from app.users.router import router as account_router
from app.wishlist.router import router as wishlist_router

app = FastAPI(title="eShop API", version="0.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.api_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Added last, so it runs first. The prefix is empty except where the API is under a path.
app.add_middleware(StripPathPrefix, prefix=settings.api_root_path)


@app.exception_handler(NotFoundError)
async def handle_not_found(_request: Request, error: NotFoundError) -> JSONResponse:
    return JSONResponse({"detail": str(error)}, status.HTTP_404_NOT_FOUND)


@app.exception_handler(ConflictError)
async def handle_conflict(_request: Request, error: ConflictError) -> JSONResponse:
    return JSONResponse({"detail": str(error)}, status.HTTP_409_CONFLICT)


@app.exception_handler(FileTooLargeError)
async def handle_file_too_large(_request: Request, error: FileTooLargeError) -> JSONResponse:
    return JSONResponse({"detail": str(error)}, status.HTTP_413_CONTENT_TOO_LARGE)


@app.exception_handler(UnsupportedFileError)
async def handle_unsupported_file(_request: Request, error: UnsupportedFileError) -> JSONResponse:
    return JSONResponse({"detail": str(error)}, status.HTTP_415_UNSUPPORTED_MEDIA_TYPE)


@app.exception_handler(NotSignedInError)
async def handle_not_signed_in(_request: Request, error: NotSignedInError) -> JSONResponse:
    return JSONResponse(
        {"detail": str(error)},
        status.HTTP_401_UNAUTHORIZED,
        headers={"WWW-Authenticate": "Bearer"},
    )


@app.exception_handler(WeakPasswordError)
async def handle_weak_password(_request: Request, error: WeakPasswordError) -> JSONResponse:
    return JSONResponse({"detail": str(error)}, status.HTTP_422_UNPROCESSABLE_CONTENT)


@app.exception_handler(TooManyAttemptsError)
async def handle_too_many_attempts(_request: Request, error: TooManyAttemptsError) -> JSONResponse:
    return JSONResponse(
        {"detail": str(error)},
        status.HTTP_429_TOO_MANY_REQUESTS,
        headers={"Retry-After": str(error.retry_after_seconds)},
    )


app.include_router(health_router)
app.include_router(auth_router)
app.include_router(account_router)
app.include_router(wishlist_router)
app.include_router(catalog_router)
app.include_router(media_router)
app.include_router(pages_router)
app.include_router(delivery_router)
app.include_router(checkout_router)
app.include_router(payments_router)
app.include_router(admin_router)
