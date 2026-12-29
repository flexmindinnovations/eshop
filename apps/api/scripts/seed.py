"""Add the sample catalogue to the database. Run it with `pnpm db:seed`.

It is safe to run again: it adds what is missing and never changes what is already there,
so your own edits to prices and stock are kept.
"""

import argparse
import asyncio
from dataclasses import dataclass

from sqlalchemy import make_url, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.catalog.models import Category, InventoryItem, Product, ProductVariant
from app.core.config import settings
from app.core.database import SessionFactory, engine
from scripts.sample_catalog import CATEGORIES, PRODUCTS, SampleProduct, SampleVariant

LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}
PAISE_PER_RUPEE = 100


@dataclass
class SeedResult:
    categories_added: int = 0
    products_added: int = 0
    variants_added: int = 0


def build_variant(sample: SampleVariant) -> ProductVariant:
    compare_at_price_paise = None
    if sample.compare_at_rupees is not None:
        compare_at_price_paise = sample.compare_at_rupees * PAISE_PER_RUPEE

    return ProductVariant(
        sku=sample.sku,
        name=" / ".join(sample.options.values()),
        options=sample.options,
        price_paise=sample.price_rupees * PAISE_PER_RUPEE,
        compare_at_price_paise=compare_at_price_paise,
        inventory_item=InventoryItem(quantity_on_hand=sample.stock),
    )


def build_product(sample: SampleProduct, category: Category) -> Product:
    return Product(
        category_id=category.id,
        name=sample.name,
        slug=sample.slug,
        brand=sample.brand,
        description=sample.description,
        status=sample.status,
        variants=[build_variant(variant) for variant in sample.variants],
    )


async def seed_catalog(session: AsyncSession) -> SeedResult:
    """Add missing categories and products. The caller commits."""
    result = SeedResult()

    existing_categories = await session.scalars(select(Category))
    categories_by_slug = {category.slug: category for category in existing_categories}

    for position, sample in enumerate(CATEGORIES):
        if sample.slug in categories_by_slug:
            continue

        parent_id = None
        if sample.parent_slug is not None:
            parent_id = categories_by_slug[sample.parent_slug].id

        category = Category(
            parent_id=parent_id,
            name=sample.name,
            slug=sample.slug,
            description=sample.description,
            sort_order=position,
        )
        session.add(category)
        # Flush now, because children and products need this category's id.
        await session.flush()
        categories_by_slug[sample.slug] = category
        result.categories_added += 1

    existing_product_slugs = set(await session.scalars(select(Product.slug)))

    for sample in PRODUCTS:
        if sample.slug in existing_product_slugs:
            continue

        session.add(build_product(sample, categories_by_slug[sample.category_slug]))
        result.products_added += 1
        result.variants_added += len(sample.variants)

    await session.flush()
    return result


async def run_seed() -> None:
    try:
        async with SessionFactory() as session:
            result = await seed_catalog(session)
            await session.commit()
    finally:
        await engine.dispose()

    print(
        f"Added {result.categories_added} categories, {result.products_added} products "
        f"and {result.variants_added} variants."
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Add the sample catalogue to the database.")
    parser.add_argument(
        "--allow-remote",
        action="store_true",
        help="allow a database that is not on this computer",
    )
    arguments = parser.parse_args()

    # Protects a live shop from getting sample products by mistake.
    host = make_url(settings.database_url).host
    if host not in LOCAL_HOSTS and not arguments.allow_remote:
        parser.error(f"DATABASE_URL points to {host}. Pass --allow-remote to seed it anyway.")

    asyncio.run(run_seed())


if __name__ == "__main__":
    main()
