"""FastAPI dependencies that guard the admin endpoints."""

from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.auth.schemas import StaffUser
from app.auth.service import authenticate_staff
from app.users.models import UserRole

# auto_error=False, so that a missing token gets the same 401 as a wrong one.
bearer_scheme = HTTPBearer(auto_error=False)


async def require_staff(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> StaffUser:
    """Allow STAFF and ADMIN. Everyone else is refused."""
    user = None
    if credentials is not None:
        user = await authenticate_staff(credentials.credentials)

    if user is None:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Sign in to continue",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if user.role not in (UserRole.STAFF, UserRole.ADMIN):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This area is for staff only")
    return user


async def require_admin(user: Annotated[StaffUser, Depends(require_staff)]) -> StaffUser:
    """Allow ADMIN only."""
    if user.role != UserRole.ADMIN:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only an admin can do this")
    return user
