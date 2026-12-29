import pytest
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.catalog.models import InventoryItem, Product, ProductVariant
from scripts.sample_catalog import CATEGORIES, PRODUCTS
from scripts.seed import seed_catalog

pytestmark = pytest.mark.anyio


async def test_seed_adds_every_product_with_stock(session: AsyncSession) -> None:
    result = await seed_catalog(session)

    assert result.categories_added == len(CATEGORIES)
    assert result.products_added == len(PRODUCTS)
    stock_rows = await session.scalar(select(func.count()).select_from(InventoryItem))
    assert stock_rows == result.variants_added


async def test_second_run_adds_nothing_and_keeps_edits(session: AsyncSession) -> None:
    await seed_catalog(session)
    variant = await session.scalar(select(ProductVariant).where(ProductVariant.sku == "KIR-TAW-30"))
    assert variant is not None
    variant.price_paise = 99900
    await session.commit()

    result = await seed_catalog(session)

    assert result.categories_added == 0
    assert result.products_added == 0
    product_count = await session.scalar(select(func.count()).select_from(Product))
    assert product_count == len(PRODUCTS)
    await session.refresh(variant)
    assert variant.price_paise == 99900
