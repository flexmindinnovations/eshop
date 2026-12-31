"""Collects every admin endpoint behind one staff check.

Include admin routers here, never in main.py directly. The dependency below then closes them to
anyone who is not signed in as staff, even if an endpoint forgets to check.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.auth.dependencies import require_staff
from app.auth.schemas import StaffUser
from app.catalog.admin_media_router import router as media_router
from app.catalog.admin_router import router as catalog_router
from app.orders.admin_router import router as orders_router
from app.pages.admin_router import router as pages_router

router = APIRouter(
    prefix="/admin",
    tags=["admin"],
    dependencies=[Depends(require_staff)],
    responses={
        status.HTTP_401_UNAUTHORIZED: {"description": "Not signed in"},
        status.HTTP_403_FORBIDDEN: {"description": "The role does not allow this"},
    },
)


@router.get("/me", operation_id="getStaffUser")
async def get_staff_user(user: Annotated[StaffUser, Depends(require_staff)]) -> StaffUser:
    """The signed-in staff user."""
    return user


router.include_router(catalog_router)
router.include_router(media_router)
router.include_router(orders_router)
router.include_router(pages_router)
