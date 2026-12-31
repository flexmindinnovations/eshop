import pytest
from httpx2 import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.catalog.models import Category, Product, ProductStatus
from app.wishlist.schemas import MAX_WISHLIST_ITEMS
from tests.test_auth import bearer, register

pytestmark = pytest.mark.anyio

WISHLIST = "/account/wishlist"


async def add_products(
    session_factory: async_sessionmaker[AsyncSession],
    slugs: list[str],
    status: ProductStatus = ProductStatus.ACTIVE,
) -> None:
    async with session_factory() as session:
        category = Category(name=slugs[0], slug=f"category-{slugs[0]}")
        session.add(category)
        await session.flush()
        for slug in slugs:
            session.add(
                Product(name=slug, slug=slug, brand="Loom", category_id=category.id, status=status)
            )
        await session.commit()


async def test_save_and_remove(
    shop_client: AsyncClient, session_factory: async_sessionmaker[AsyncSession]
) -> None:
    await add_products(session_factory, ["kurta", "saree"])
    headers = bearer(await register(shop_client))

    await shop_client.put(f"{WISHLIST}/kurta", headers=headers)
    await shop_client.put(f"{WISHLIST}/saree", headers=headers)
    # Saving twice changes nothing.
    again = await shop_client.put(f"{WISHLIST}/kurta", headers=headers)
    assert again.json() == {"slugs": ["saree", "kurta"]}

    removed = await shop_client.delete(f"{WISHLIST}/saree", headers=headers)
    assert removed.json() == {"slugs": ["kurta"]}
    # Removing something that is not there is fine too, for example from a second tab.
    assert (await shop_client.delete(f"{WISHLIST}/saree", headers=headers)).status_code == 200


async def test_merge_puts_the_browsers_products_first(
    shop_client: AsyncClient, session_factory: async_sessionmaker[AsyncSession]
) -> None:
    await add_products(session_factory, ["kurta", "saree", "lamp"])
    await add_products(session_factory, ["draft"], ProductStatus.DRAFT)
    headers = bearer(await register(shop_client))
    await shop_client.put(f"{WISHLIST}/kurta", headers=headers)

    body = {"slugs": ["lamp", "gone", "draft", "saree", "kurta"]}
    merged = await shop_client.post(f"{WISHLIST}/merge", json=body, headers=headers)
    assert merged.json() == {"slugs": ["lamp", "saree", "kurta"]}
    empty = await shop_client.post(f"{WISHLIST}/merge", json={"slugs": []}, headers=headers)
    assert empty.json() == merged.json()


async def test_the_oldest_product_drops_out_of_a_full_list(
    shop_client: AsyncClient, session_factory: async_sessionmaker[AsyncSession]
) -> None:
    slugs = [f"product-{number}" for number in range(MAX_WISHLIST_ITEMS + 1)]
    await add_products(session_factory, slugs)
    headers = bearer(await register(shop_client))
    await shop_client.post(f"{WISHLIST}/merge", json={"slugs": slugs[:-1]}, headers=headers)

    added = await shop_client.put(f"{WISHLIST}/{slugs[-1]}", headers=headers)
    assert added.json()["slugs"] == [slugs[-1], *slugs[:-2]]


async def test_each_customer_has_their_own_list(
    shop_client: AsyncClient, session_factory: async_sessionmaker[AsyncSession]
) -> None:
    await add_products(session_factory, ["kurta"])
    asha = bearer(await register(shop_client))
    ravi = bearer(await register(shop_client, "ravi@example.com"))
    await shop_client.put(f"{WISHLIST}/kurta", headers=asha)

    await shop_client.delete(f"{WISHLIST}/kurta", headers=ravi)
    assert (await shop_client.get(WISHLIST, headers=ravi)).json() == {"slugs": []}
    assert (await shop_client.get(WISHLIST, headers=asha)).json() == {"slugs": ["kurta"]}
    assert (await shop_client.get(WISHLIST)).status_code == 401


async def test_unknown_products_are_refused(shop_client: AsyncClient) -> None:
    headers = bearer(await register(shop_client))
    assert (await shop_client.put(f"{WISHLIST}/nothing", headers=headers)).status_code == 404
