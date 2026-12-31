"""Admin endpoints for storefront pages. app/admin.py adds the /admin prefix and staff check.

Staff can look and preview. Only an admin can change and publish.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.dependencies import require_admin
from app.auth.schemas import StaffUser
from app.core.database import get_session
from app.pages import service
from app.pages.models import PageKey
from app.pages.preview import create_preview_link
from app.pages.schemas import AdminPage, PageDraftInput, PreviewLink, PublishRequest

router = APIRouter(prefix="/pages")

SessionDependency = Annotated[AsyncSession, Depends(get_session)]
AdminDependency = Annotated[StaffUser, Depends(require_admin)]

CONFLICT = {status.HTTP_409_CONFLICT: {"description": "Someone else changed the page first"}}


@router.get("/{page}", operation_id="adminGetPage")
async def get_page(page: PageKey, session: SessionDependency) -> AdminPage:
    """The draft of a page, what is live, and what was published before."""
    return await service.load_admin_page(session, page)


@router.put("/{page}/draft", operation_id="adminSavePageDraft", responses=CONFLICT)
async def save_draft(
    page: PageKey, data: PageDraftInput, session: SessionDependency, user: AdminDependency
) -> AdminPage:
    """Replace the draft. To undo changes or go back to an old version, send its sections."""
    return await service.save_draft(session, page, data, user.name)


@router.post("/{page}/publish", operation_id="adminPublishPage", responses=CONFLICT)
async def publish(
    page: PageKey, data: PublishRequest, session: SessionDependency, user: AdminDependency
) -> AdminPage:
    """Show the draft to shoppers."""
    return await service.publish_draft(session, page, data.revision, user.name)


@router.post("/{page}/preview-link", operation_id="adminCreatePagePreviewLink")
async def create_link(page: PageKey) -> PreviewLink:
    """An address in the storefront that shows the draft for two hours."""
    return create_preview_link(page)
