"""FastAPI dependencies that find out who is calling and guard endpoints."""

from typing import Annotated

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.models import AuthClient, AuthSession
from app.auth.schemas import StaffUser
from app.auth.service import STAFF_ROLES, find_session
from app.core.config import settings
from app.core.database import get_session
from app.core.errors import NotSignedInError
from app.users.models import User, UserRole

# auto_error=False, so that a missing token gets the same 401 as a wrong one.
bearer_scheme = HTTPBearer(auto_error=False)

Credentials = Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)]
SessionDependency = Annotated[AsyncSession, Depends(get_session)]


async def require_known_origin(request: Request) -> None:
    """Refuse requests that a page of another site sends with our cookie."""
    origin = request.headers.get("origin")
    if origin is not None and origin not in settings.api_cors_origins:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This site cannot sign people in")


async def require_session(credentials: Credentials, session: SessionDependency) -> AuthSession:
    """Allow anybody who is signed in."""
    if credentials is None:
        raise NotSignedInError("Sign in to continue")
    return await find_session(session, credentials.credentials)


async def require_customer(
    auth_session: Annotated[AuthSession, Depends(require_session)],
) -> AuthSession:
    """Allow a sign-in on the storefront. Staff can shop too, with a separate sign-in."""
    if auth_session.client != AuthClient.STOREFRONT:
        raise NotSignedInError("Sign in to continue")
    return auth_session


async def find_customer(credentials: Credentials, session: SessionDependency) -> User | None:
    """The signed-in shopper, or None for a guest.

    A token that no longer works is refused, not treated as a guest: the storefront then gets a
    new one, and the order is not lost from the account.
    """
    if credentials is None:
        return None
    auth_session = await require_customer(await find_session(session, credentials.credentials))
    return auth_session.user


async def require_staff(
    auth_session: Annotated[AuthSession, Depends(require_session)],
) -> StaffUser:
    """Allow STAFF and ADMIN who signed in to the admin portal. Everyone else is refused."""
    user = auth_session.user
    if auth_session.client != AuthClient.ADMIN or user.role not in STAFF_ROLES:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This area is for staff only")
    return StaffUser(name=user.full_name, role=user.role)


async def require_admin(user: Annotated[StaffUser, Depends(require_staff)]) -> StaffUser:
    """Allow ADMIN only."""
    if user.role != UserRole.ADMIN:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only an admin can do this")
    return user
