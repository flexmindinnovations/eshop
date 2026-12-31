"""Accounts, sign-in sessions and the links sent by email.

A sign-in gives the browser two things:

- An access token, a JWT that lasts 15 minutes. The page keeps it in memory and sends it with
  each request.
- A session cookie that scripts cannot read. It is only good for getting the next access token.
  Its secret changes each time, so a stolen copy is noticed: when an old secret comes back, the
  session ends for everybody who has it.
"""

import hmac
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.auth.models import AccountToken, AccountTokenPurpose, AuthClient, AuthSession
from app.auth.passwords import check_password_strength, hash_password, verify_password
from app.auth.schemas import RegisterRequest
from app.auth.tokens import create_secret, hash_secret, read_access_token
from app.core.errors import ConflictError, NotFoundError, NotSignedInError
from app.outbox.service import add_event
from app.users.models import User, UserRole

STAFF_ROLES = (UserRole.STAFF, UserRole.ADMIN)

# A shopper stays signed in while they come back within 30 days. Staff sign in each working day.
SESSION_LIFETIME = {
    AuthClient.STOREFRONT: timedelta(days=30),
    AuthClient.ADMIN: timedelta(hours=12),
}
# How long the previous secret still works, for tabs that refresh at the same time.
REFRESH_OVERLAP = timedelta(seconds=30)

ACCOUNT_TOKEN_LIFETIME = {
    AccountTokenPurpose.VERIFY_EMAIL: timedelta(days=3),
    AccountTokenPurpose.RESET_PASSWORD: timedelta(hours=1),
}

WRONG_LOGIN = "The email address or password is not right"
SESSION_ENDED = "Sign in to continue"


@dataclass
class SignIn:
    user: User
    session: AuthSession
    # The new cookie value, or None when the browser already has a newer one.
    cookie: str | None


def may_use(user: User, client: AuthClient) -> bool:
    if not user.is_active:
        return False
    return client == AuthClient.STOREFRONT or user.role in STAFF_ROLES


async def find_user(session: AsyncSession, email: str) -> User | None:
    return await session.scalar(select(User).where(func.lower(User.email) == email.lower()))


# ---------- Sessions ----------


async def start_session(session: AsyncSession, user: User, client: AuthClient) -> SignIn:
    now = datetime.now(UTC)
    await session.execute(
        delete(AuthSession).where(AuthSession.user_id == user.id, AuthSession.expires_at <= now)
    )
    secret = create_secret()
    auth_session = AuthSession(
        user_id=user.id,
        client=client,
        secret_hash=hash_secret(secret),
        refreshed_at=now,
        expires_at=now + SESSION_LIFETIME[client],
    )
    session.add(auth_session)
    await session.flush()
    return SignIn(user, auth_session, f"{auth_session.id}.{secret}")


async def refresh_session(session: AsyncSession, client: AuthClient, cookie: str) -> SignIn:
    """Exchange the cookie for a new one."""
    session_id, _, secret = cookie.partition(".")
    try:
        parsed_id = uuid.UUID(session_id)
    except ValueError as error:
        raise NotSignedInError(SESSION_ENDED) from error

    # The lock makes parallel refreshes of one session take turns.
    auth_session = await session.scalar(
        select(AuthSession)
        .where(AuthSession.id == parsed_id, AuthSession.client == client)
        .options(joinedload(AuthSession.user, innerjoin=True))
        .with_for_update(of=AuthSession)
        .execution_options(populate_existing=True)
    )
    if auth_session is None:
        raise NotSignedInError(SESSION_ENDED)

    now = datetime.now(UTC)
    secret_hash = hash_secret(secret)
    user = auth_session.user

    if auth_session.expires_at > now and may_use(user, client):
        if hmac.compare_digest(secret_hash, auth_session.secret_hash):
            new_secret = create_secret()
            auth_session.previous_secret_hash = auth_session.secret_hash
            auth_session.secret_hash = hash_secret(new_secret)
            auth_session.refreshed_at = now
            if client == AuthClient.STOREFRONT:
                auth_session.expires_at = now + SESSION_LIFETIME[client]
            await session.commit()
            return SignIn(user, auth_session, f"{auth_session.id}.{new_secret}")

        is_previous = auth_session.previous_secret_hash is not None and hmac.compare_digest(
            secret_hash, auth_session.previous_secret_hash
        )
        if is_previous and now - auth_session.refreshed_at < REFRESH_OVERLAP:
            await session.commit()
            return SignIn(user, auth_session, None)

    # It expired, the account was closed, or somebody used an old copy of the cookie.
    await session.delete(auth_session)
    await session.commit()
    raise NotSignedInError(SESSION_ENDED)


async def end_session(session: AsyncSession, client: AuthClient, cookie: str) -> None:
    session_id, _, secret = cookie.partition(".")
    try:
        parsed_id = uuid.UUID(session_id)
    except ValueError:
        return
    secret_hash = hash_secret(secret)
    await session.execute(
        delete(AuthSession).where(
            AuthSession.id == parsed_id,
            AuthSession.client == client,
            (AuthSession.secret_hash == secret_hash)
            | (AuthSession.previous_secret_hash == secret_hash),
        )
    )
    await session.commit()


async def find_session(session: AsyncSession, access_token: str) -> AuthSession:
    """The session behind an access token, with its user. Raises NotSignedInError.

    It is read from the database on every request, so that signing out, closing an account or
    changing a role works at once and not when the token expires.
    """
    token = read_access_token(access_token)
    auth_session = await session.scalar(
        select(AuthSession)
        .where(
            AuthSession.id == token.session_id,
            AuthSession.client == token.client,
            AuthSession.expires_at > func.now(),
        )
        .options(joinedload(AuthSession.user, innerjoin=True))
    )
    if auth_session is None or not auth_session.user.is_active:
        raise NotSignedInError(SESSION_ENDED)
    return auth_session


# ---------- Sign-up and sign-in ----------


async def register(session: AsyncSession, request: RegisterRequest) -> SignIn:
    check_password_strength(request.password, request.email)
    password_hash = await hash_password(request.password)
    user = User(
        email=request.email,
        full_name=request.full_name,
        password_hash=password_hash,
        role=UserRole.CUSTOMER,
    )
    session.add(user)
    try:
        await session.flush()
    except IntegrityError as error:
        await session.rollback()
        raise ConflictError("An account with this email address already exists") from error
    request_email_verification(session, user)
    sign_in = await start_session(session, user, AuthClient.STOREFRONT)
    await session.commit()
    return sign_in


async def log_in(session: AsyncSession, client: AuthClient, email: str, password: str) -> SignIn:
    user = await find_user(session, email)
    password_hash = None if user is None else user.password_hash
    is_right = await verify_password(password_hash, password)
    # One answer for every reason, so that nobody learns which accounts exist or are staff.
    if user is None or not is_right or not may_use(user, client):
        raise NotSignedInError(WRONG_LOGIN)
    sign_in = await start_session(session, user, client)
    await session.commit()
    return sign_in


# ---------- Links sent by email ----------


def request_email_verification(session: AsyncSession, user: User) -> None:
    """The caller commits."""
    add_event(session, "user.email_verification_requested", "user", user.id)


async def request_password_reset(session: AsyncSession, email: str) -> None:
    """Does nothing for an unknown address. The caller must not reveal that."""
    user = await find_user(session, email)
    if user is not None and user.is_active:
        add_event(session, "user.password_reset_requested", "user", user.id)
        await session.commit()


async def create_account_token(
    session: AsyncSession, user: User, purpose: AccountTokenPurpose
) -> str:
    """Make a new link token. Older links for the same purpose stop working."""
    await session.execute(
        delete(AccountToken).where(AccountToken.user_id == user.id, AccountToken.purpose == purpose)
    )
    token = create_secret()
    session.add(
        AccountToken(
            user_id=user.id,
            purpose=purpose,
            token_hash=hash_secret(token),
            expires_at=datetime.now(UTC) + ACCOUNT_TOKEN_LIFETIME[purpose],
        )
    )
    return token


async def use_account_token(
    session: AsyncSession, token: str, purpose: AccountTokenPurpose
) -> User:
    """Delete the token and return its user. Of two parallel requests, only one gets it."""
    user_id = await session.scalar(
        delete(AccountToken)
        .where(
            AccountToken.token_hash == hash_secret(token),
            AccountToken.purpose == purpose,
            AccountToken.expires_at > func.now(),
        )
        .returning(AccountToken.user_id)
    )
    user = None if user_id is None else await session.get(User, user_id)
    if user is None or not user.is_active:
        raise NotFoundError("This link has expired or was used before. Ask for a new one")
    return user


async def verify_email(session: AsyncSession, token: str) -> None:
    user = await use_account_token(session, token, AccountTokenPurpose.VERIFY_EMAIL)
    user.email_verified_at = datetime.now(UTC)
    await session.commit()


async def reset_password(session: AsyncSession, token: str, new_password: str) -> None:
    user = await use_account_token(session, token, AccountTokenPurpose.RESET_PASSWORD)
    # If the password is refused, nothing is committed and the link keeps working.
    check_password_strength(new_password, user.email)
    user.password_hash = await hash_password(new_password)
    # The link arrived, so the address is theirs.
    if user.email_verified_at is None:
        user.email_verified_at = datetime.now(UTC)
    await session.execute(delete(AuthSession).where(AuthSession.user_id == user.id))
    add_event(session, "user.password_changed", "user", user.id)
    await session.commit()


async def change_password(
    session: AsyncSession, auth_session: AuthSession, current_password: str, new_password: str
) -> None:
    """Signs out every other browser."""
    user = auth_session.user
    if not await verify_password(user.password_hash, current_password):
        raise ConflictError("The current password is not right")
    check_password_strength(new_password, user.email)
    user.password_hash = await hash_password(new_password)
    await session.execute(
        delete(AuthSession).where(AuthSession.user_id == user.id, AuthSession.id != auth_session.id)
    )
    # A reset link that is still in the mailbox must not undo this.
    await session.execute(
        delete(AccountToken).where(
            AccountToken.user_id == user.id,
            AccountToken.purpose == AccountTokenPurpose.RESET_PASSWORD,
        )
    )
    add_event(session, "user.password_changed", "user", user.id)
    await session.commit()
