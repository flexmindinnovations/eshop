import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.catalog.models import Product, ProductStatus
from app.core.errors import NotFoundError
from app.wishlist.models import WishlistItem
from app.wishlist.schemas import MAX_WISHLIST_ITEMS, Wishlist


async def load_wishlist(session: AsyncSession, user_id: uuid.UUID) -> Wishlist:
    slugs = await session.scalars(
        select(Product.slug)
        .join(WishlistItem, WishlistItem.product_id == Product.id)
        .where(WishlistItem.user_id == user_id)
        .order_by(WishlistItem.added_at.desc())
        .limit(MAX_WISHLIST_ITEMS)
    )
    return Wishlist(slugs=list(slugs))


async def add_products(session: AsyncSession, user_id: uuid.UUID, slugs: list[str]) -> int:
    """Save the products, the first one as the newest. Returns how many of them are on sale."""
    found = await session.execute(
        select(Product.slug, Product.id).where(
            Product.slug.in_(slugs), Product.status == ProductStatus.ACTIVE
        )
    )
    product_ids = {slug: product_id for slug, product_id in found}
    now = datetime.now(UTC)
    rows = [
        {
            "id": uuid.uuid4(),
            "user_id": user_id,
            "product_id": product_ids[slug],
            "added_at": now - timedelta(microseconds=position),
        }
        for position, slug in enumerate(slugs)
        if slug in product_ids
    ]
    if rows:
        # A product that is saved already keeps its place.
        await session.execute(insert(WishlistItem).values(rows).on_conflict_do_nothing())
        await remove_oldest(session, user_id)
    await session.commit()
    return len(rows)


async def remove_oldest(session: AsyncSession, user_id: uuid.UUID) -> None:
    """Keep the list at its maximum length."""
    past_the_limit = (
        select(WishlistItem.id)
        .where(WishlistItem.user_id == user_id)
        .order_by(WishlistItem.added_at.desc())
        .offset(MAX_WISHLIST_ITEMS)
    )
    await session.execute(delete(WishlistItem).where(WishlistItem.id.in_(past_the_limit)))


async def add_product(session: AsyncSession, user_id: uuid.UUID, slug: str) -> None:
    if await add_products(session, user_id, [slug]) == 0:
        raise NotFoundError("This product is no longer on sale")


async def remove_product(session: AsyncSession, user_id: uuid.UUID, slug: str) -> None:
    product_id = select(Product.id).where(Product.slug == slug).scalar_subquery()
    await session.execute(
        delete(WishlistItem).where(
            WishlistItem.user_id == user_id, WishlistItem.product_id == product_id
        )
    )
    await session.commit()
