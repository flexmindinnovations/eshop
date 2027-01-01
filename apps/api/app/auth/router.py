"""Sign-up, sign-in and password reset. {client} is the app: storefront or admin."""

from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response, status

from app.auth import service
from app.auth.dependencies import SessionDependency, require_known_origin
from app.auth.models import AuthClient
from app.auth.rate_limit import RateLimiter, get_rate_limiter, limit_key
from app.auth.schemas import (
    AccountUser,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    SignedInResponse,
    VerifyEmailRequest,
)
from app.auth.tokens import ACCESS_TOKEN_LIFETIME, create_access_token
from app.core.config import settings
from app.core.errors import NotSignedInError

COOKIE_NAME = "eshop_session"

QUARTER_HOUR = 15 * 60
HOUR = 60 * 60

router = APIRouter(prefix="/auth", tags=["auth"], dependencies=[Depends(require_known_origin)])

LimiterDependency = Annotated[RateLimiter, Depends(get_rate_limiter)]


def cookie_path(client: AuthClient) -> str:
    # Each app has its own cookie, so signing in to one does not sign you out of the other.
    # The browser sends the cookie by the public path, which includes the API's prefix.
    return f"{settings.api_root_path}/auth/{client.value}"


def ip_address(request: Request) -> str:
    return request.client.host if request.client is not None else "unknown"


def signed_in(response: Response, client: AuthClient, sign_in: service.SignIn) -> SignedInResponse:
    if sign_in.cookie is not None:
        response.set_cookie(
            COOKIE_NAME,
            sign_in.cookie,
            max_age=int(service.SESSION_LIFETIME[client].total_seconds()),
            path=cookie_path(client),
            httponly=True,
            samesite="lax",
            secure=settings.storefront_url.startswith("https://"),
        )
    # Browsers and proxies must never keep a copy of a token.
    response.headers["Cache-Control"] = "no-store"
    return SignedInResponse(
        access_token=create_access_token(sign_in.session.id, client),
        expires_in_seconds=int(ACCESS_TOKEN_LIFETIME.total_seconds()),
        user=AccountUser.from_user(sign_in.user),
    )


# ---------- One address each, for the storefront ----------


@router.post(
    "/storefront/register",
    operation_id="register",
    status_code=status.HTTP_201_CREATED,
    responses={status.HTTP_409_CONFLICT: {"description": "The email address has an account"}},
)
async def register(
    body: RegisterRequest,
    request: Request,
    response: Response,
    session: SessionDependency,
    limiter: LimiterDependency,
) -> SignedInResponse:
    """Create a customer account and sign in. Also sends an email to confirm the address."""
    await limiter.count_attempt(limit_key("register", ip_address(request)), 20, HOUR)
    sign_in = await service.register(session, body)
    return signed_in(response, AuthClient.STOREFRONT, sign_in)


@router.post(
    "/password/forgot", operation_id="forgotPassword", status_code=status.HTTP_202_ACCEPTED
)
async def forgot_password(
    body: ForgotPasswordRequest,
    request: Request,
    session: SessionDependency,
    limiter: LimiterDependency,
) -> None:
    """Email a reset link. The answer is the same when the address has no account."""
    await limiter.count_attempt(limit_key("forgot-ip", ip_address(request)), 20, HOUR)
    await limiter.count_attempt(limit_key("forgot-email", body.email), 5, HOUR)
    await service.request_password_reset(session, body.email)


@router.post(
    "/password/reset", operation_id="resetPassword", status_code=status.HTTP_204_NO_CONTENT
)
async def reset_password(
    body: ResetPasswordRequest,
    request: Request,
    session: SessionDependency,
    limiter: LimiterDependency,
) -> None:
    """Choose a new password with the emailed token. Signs out every browser."""
    await limiter.count_attempt(limit_key("reset", ip_address(request)), 30, HOUR)
    await service.reset_password(session, body.token, body.new_password)


@router.post("/email/verify", operation_id="verifyEmail", status_code=status.HTTP_204_NO_CONTENT)
async def verify_email(
    body: VerifyEmailRequest,
    request: Request,
    session: SessionDependency,
    limiter: LimiterDependency,
) -> None:
    """Confirm an email address with the emailed token."""
    await limiter.count_attempt(limit_key("verify", ip_address(request)), 30, HOUR)
    await service.verify_email(session, body.token)


# ---------- For both apps ----------


@router.post(
    "/{client}/login",
    operation_id="logIn",
    responses={
        status.HTTP_401_UNAUTHORIZED: {"description": "Wrong email or password"},
        status.HTTP_429_TOO_MANY_REQUESTS: {"description": "Too many attempts"},
    },
)
async def log_in(
    client: AuthClient,
    body: LoginRequest,
    request: Request,
    response: Response,
    session: SessionDependency,
    limiter: LimiterDependency,
) -> SignedInResponse:
    """Sign in. The admin portal accepts staff accounts only."""
    address = ip_address(request)
    person_key = limit_key("login", address, body.email)
    # Per person first. Then per address, against one computer that tries many accounts, and per
    # account, against many computers that try one.
    await limiter.count_attempt(person_key, 10, QUARTER_HOUR)
    await limiter.count_attempt(limit_key("login-ip", address), 100, QUARTER_HOUR)
    await limiter.count_attempt(limit_key("login-email", body.email), 100, HOUR)

    sign_in = await service.log_in(session, client, body.email, body.password)
    await limiter.forget_attempts(person_key)
    return signed_in(response, client, sign_in)


@router.post(
    "/{client}/refresh",
    operation_id="refreshSession",
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Nobody is signed in"}},
)
async def refresh(
    client: AuthClient, request: Request, response: Response, session: SessionDependency
) -> SignedInResponse:
    """Get a new access token with the session cookie, for example after a page reload."""
    cookie = request.cookies.get(COOKIE_NAME)
    if cookie is None:
        raise NotSignedInError("Sign in to continue")
    sign_in = await service.refresh_session(session, client, cookie)
    return signed_in(response, client, sign_in)


@router.post("/{client}/logout", operation_id="logOut", status_code=status.HTTP_204_NO_CONTENT)
async def log_out(
    client: AuthClient, request: Request, response: Response, session: SessionDependency
) -> None:
    """End the session. The access token stops working too."""
    cookie = request.cookies.get(COOKIE_NAME)
    if cookie is not None:
        await service.end_session(session, client, cookie)
    response.delete_cookie(
        COOKIE_NAME,
        path=cookie_path(client),
        httponly=True,
        samesite="lax",
        secure=settings.storefront_url.startswith("https://"),
    )
