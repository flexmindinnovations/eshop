"""Reads and changes the sections of a storefront page.

Staff save a draft as often as they like. Publishing copies it into a new version, and the
newest version is what shoppers see.
"""

import logging

from pydantic import TypeAdapter, ValidationError
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.catalog.models import Category, Product, ProductStatus, ProductVariant
from app.catalog.service import main_image_url
from app.core.errors import ConflictError
from app.pages.default_sections import DEFAULT_SECTIONS
from app.pages.models import PageDraft, PageKey, PageVersion, SectionData
from app.pages.schemas import (
    AdminPage,
    PageContent,
    PageDraftInput,
    PageProduct,
    PageSection,
    ProductRowSection,
    PromoBandSection,
    PublishedVersion,
)

logger = logging.getLogger(__name__)

VERSIONS_SHOWN = 20
ORIGINAL_AUTHOR = "eShop"
CHANGED_BY_SOMEONE_ELSE = (
    "Someone else has changed this page in the meantime. Reload it to see their changes."
)

section_adapter: TypeAdapter[PageSection] = TypeAdapter(PageSection)


def read_sections(data: SectionData) -> list[PageSection]:
    """Turn saved sections into objects.

    One that no longer fits the code, such as a section type that was removed, is left out.
    Otherwise it would take the whole page down.
    """
    sections = []
    for item in data:
        try:
            sections.append(section_adapter.validate_python(item))
        except ValidationError:
            logger.exception("Left out a page section that cannot be read: %s", item.get("id"))
    return sections


def write_sections(sections: list[PageSection]) -> SectionData:
    return [section.model_dump(mode="json") for section in sections]


async def load_versions(session: AsyncSession, page: PageKey, limit: int) -> list[PageVersion]:
    versions = await session.scalars(
        select(PageVersion)
        .where(PageVersion.page == page)
        .order_by(PageVersion.number.desc())
        .limit(limit)
    )
    return list(versions)


async def load_live_page(session: AsyncSession, page: PageKey) -> PageContent:
    versions = await load_versions(session, page, limit=1)
    sections = read_sections(versions[0].sections) if versions else DEFAULT_SECTIONS[page]
    return PageContent(sections=[section for section in sections if section.is_visible])


async def load_draft_page(session: AsyncSession, page: PageKey) -> PageContent:
    """The page as it would look after publishing the draft."""
    draft = await session.get(PageDraft, page)
    if draft is None:
        return await load_live_page(session, page)
    sections = read_sections(draft.sections)
    return PageContent(sections=[section for section in sections if section.is_visible])


def named_product_slugs(sections: list[PageSection]) -> set[str]:
    slugs: set[str] = set()
    for section in sections:
        if isinstance(section, ProductRowSection):
            slugs.update(section.product_slugs)
        if isinstance(section, PromoBandSection) and section.product_slug is not None:
            slugs.add(section.product_slug)
    return slugs


async def load_named_products(
    session: AsyncSession, sections: list[PageSection]
) -> list[PageProduct]:
    # The same rules as the shop's: a hidden category or no active variant means not on sale.
    has_active_variant = (
        select(ProductVariant.id)
        .where(ProductVariant.product_id == Product.id, ProductVariant.is_active.is_(True))
        .exists()
    )
    rows = await session.execute(
        select(Product, Category.is_active, has_active_variant)
        .join(Category, Category.id == Product.category_id)
        .where(Product.slug.in_(named_product_slugs(sections)))
        .options(selectinload(Product.media))
        .order_by(Product.name, Product.id)
    )
    return [
        PageProduct(
            slug=product.slug,
            name=product.name,
            image_url=main_image_url(product.media),
            is_on_sale=product.status == ProductStatus.ACTIVE and is_category_active and is_sold,
        )
        for product, is_category_active, is_sold in rows
    ]


async def load_admin_page(session: AsyncSession, page: PageKey) -> AdminPage:
    draft = await session.get(PageDraft, page, populate_existing=True)
    versions = await load_versions(session, page, limit=VERSIONS_SHOWN)
    live_sections = read_sections(versions[0].sections) if versions else DEFAULT_SECTIONS[page]
    sections = live_sections if draft is None else read_sections(draft.sections)

    return AdminPage(
        revision=0 if draft is None else draft.revision,
        sections=sections,
        has_unpublished_changes=sections != live_sections,
        updated_at=None if draft is None else draft.updated_at,
        updated_by=None if draft is None else draft.updated_by,
        live_sections=live_sections,
        versions=[
            PublishedVersion(
                number=version.number,
                published_at=version.created_at,
                published_by=version.published_by,
                sections=read_sections(version.sections),
            )
            for version in versions
        ],
        products=await load_named_products(session, sections),
    )


async def lock_draft(session: AsyncSession, page: PageKey, revision: int, name: str) -> PageDraft:
    """The draft, locked until the commit. Refuses a caller who has not seen the newest one."""
    # Does nothing when there is a draft already.
    await session.execute(
        insert(PageDraft)
        .values(
            page=page,
            sections=write_sections(DEFAULT_SECTIONS[page]),
            revision=0,
            updated_by=name,
        )
        .on_conflict_do_nothing(index_elements=[PageDraft.page])
    )
    draft = await session.get_one(PageDraft, page, with_for_update=True, populate_existing=True)
    if draft.revision != revision:
        await session.rollback()
        raise ConflictError(CHANGED_BY_SOMEONE_ELSE)
    return draft


async def save_draft(
    session: AsyncSession, page: PageKey, data: PageDraftInput, name: str
) -> AdminPage:
    draft = await lock_draft(session, page, data.revision, name)
    draft.sections = write_sections(data.sections)
    draft.revision += 1
    draft.updated_by = name
    await session.commit()
    return await load_admin_page(session, page)


async def publish_draft(
    session: AsyncSession, page: PageKey, revision: int, name: str
) -> AdminPage:
    # The lock also makes two people who publish at once wait for each other.
    draft = await lock_draft(session, page, revision, name)
    versions = await load_versions(session, page, limit=1)
    if versions:
        live = versions[0]
    else:
        # Keep the page that the shop started with, so that it can be restored too.
        live = PageVersion(
            page=page,
            number=1,
            sections=write_sections(DEFAULT_SECTIONS[page]),
            published_by=ORIGINAL_AUTHOR,
        )
        session.add(live)

    if not any(section.is_visible for section in read_sections(draft.sections)):
        await session.rollback()
        raise ConflictError("Show at least one section before you publish")
    if draft.sections == live.sections:
        await session.rollback()
        raise ConflictError("There are no changes to publish")
    session.add(
        PageVersion(page=page, number=live.number + 1, sections=draft.sections, published_by=name)
    )
    await session.commit()
    return await load_admin_page(session, page)
