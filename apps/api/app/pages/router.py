from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_session
from app.pages import service
from app.pages.models import PageKey
from app.pages.preview import check_preview_token
from app.pages.schemas import PageContent

router = APIRouter(prefix="/pages", tags=["pages"])

SessionDependency = Annotated[AsyncSession, Depends(get_session)]


@router.get("/{page}", operation_id="getPage")
async def get_page(page: PageKey, session: SessionDependency) -> PageContent:
    """The published sections of a page, from top to bottom."""
    return await service.load_live_page(session, page)


@router.get(
    "/{page}/preview",
    operation_id="getPagePreview",
    responses={status.HTTP_404_NOT_FOUND: {"description": "The preview link has expired"}},
)
async def get_page_preview(
    page: PageKey, token: Annotated[str, Query(max_length=1000)], session: SessionDependency
) -> PageContent:
    """The sections that staff have not published yet."""
    check_preview_token(token, page)
    return await service.load_draft_page(session, page)
