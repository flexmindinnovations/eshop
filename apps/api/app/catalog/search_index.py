"""Keeps the Meilisearch "products" index in step with the database."""

import uuid

import httpx2
from pydantic import SecretStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.catalog.models import Product, ProductStatus

TIMEOUT_SECONDS = 10


class SearchClient:
    def __init__(self, http: httpx2.AsyncClient, url: str, api_key: SecretStr) -> None:
        self.http = http
        self.documents_url = f"{url.rstrip('/')}/indexes/products/documents"
        self.headers = {"Authorization": f"Bearer {api_key.get_secret_value()}"}

    async def save_product(self, document: dict[str, object]) -> None:
        """Add or replace one product. Meilisearch queues the change and applies it shortly."""
        response = await self.http.post(
            self.documents_url,
            params={"primaryKey": "id"},
            json=[document],
            headers=self.headers,
            timeout=TIMEOUT_SECONDS,
        )
        response.raise_for_status()

    async def delete_product(self, product_id: uuid.UUID) -> None:
        response = await self.http.delete(
            f"{self.documents_url}/{product_id}", headers=self.headers, timeout=TIMEOUT_SECONDS
        )
        response.raise_for_status()


async def index_product(session: AsyncSession, search: SearchClient, product_id: uuid.UUID) -> None:
    """Send the product as it is now, or remove it when shoppers may not see it."""
    # The lock makes workers index one product in turn, so an older version never lands last.
    # key_share still lets others add variants to the product meanwhile.
    product = await session.scalar(
        select(Product)
        .where(Product.id == product_id)
        .options(selectinload(Product.category), selectinload(Product.variants))
        .with_for_update(key_share=True)
    )
    variants = [] if product is None else [item for item in product.variants if item.is_active]

    if (
        product is None
        or product.status != ProductStatus.ACTIVE
        or not product.category.is_active
        or not variants
    ):
        await search.delete_product(product_id)
        return

    await search.save_product(
        {
            "id": str(product.id),
            "slug": product.slug,
            "name": product.name,
            "brand": product.brand,
            "description": product.description,
            "category_slug": product.category.slug,
            "category_name": product.category.name,
            "price_paise": min(variant.price_paise for variant in variants),
            "options": [variant.options for variant in variants],
        }
    )
