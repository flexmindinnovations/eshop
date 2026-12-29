"""Stock reservations. The caller commits.

When one transaction changes several variants, change them in the order of their ids. Two
transactions then always lock the rows in the same order and cannot deadlock.
"""

import uuid

from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.catalog.models import InventoryItem


async def reserve_stock(session: AsyncSession, variant_id: uuid.UUID, quantity: int) -> bool:
    """Hold stock for an order. Returns False, and changes nothing, when there is too little.

    The check and the change are one UPDATE. If two shoppers want the last unit, PostgreSQL makes
    the second UPDATE wait for the first and then check the stock again.
    """
    result = await session.execute(
        update(InventoryItem)
        .where(
            InventoryItem.variant_id == variant_id,
            InventoryItem.quantity_on_hand - InventoryItem.quantity_reserved >= quantity,
        )
        .values(quantity_reserved=InventoryItem.quantity_reserved + quantity)
    )
    return result.rowcount == 1


async def release_stock(session: AsyncSession, variant_id: uuid.UUID, quantity: int) -> None:
    """Give back stock that reserve_stock held."""
    await session.execute(
        update(InventoryItem)
        .where(InventoryItem.variant_id == variant_id)
        .values(quantity_reserved=InventoryItem.quantity_reserved - quantity)
    )
