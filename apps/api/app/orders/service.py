"""Order changes shared by checkout, payments and the worker. The caller commits.

Lock order: the order row first, then its payment, then stock by variant id.
"""

import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.catalog.inventory import release_stock
from app.orders.models import Order, OrderItem, OrderStatus


async def lock_order(session: AsyncSession, order_id: uuid.UUID) -> Order | None:
    """Load an order with SELECT ... FOR UPDATE, so nobody else changes it until the commit."""
    return await session.scalar(
        select(Order)
        .where(Order.id == order_id)
        .with_for_update()
        # Replace values loaded before the lock, which may be out of date.
        .execution_options(populate_existing=True)
    )


async def release_order_stock(session: AsyncSession, order: Order) -> None:
    items = await session.scalars(
        select(OrderItem).where(OrderItem.order_id == order.id).order_by(OrderItem.variant_id)
    )
    for item in items:
        await release_stock(session, item.variant_id, item.quantity)


async def cancel_unpaid_order(session: AsyncSession, order: Order) -> None:
    """Cancel an order nobody has paid for and release its stock. Lock the order first.

    A payment that still arrives afterwards is refunded by the payment webhook.
    """
    if order.status != OrderStatus.PENDING_PAYMENT:
        raise ValueError(f"Order {order.order_number} is {order.status}, not PENDING_PAYMENT")
    await release_order_stock(session, order)
    order.status = OrderStatus.CANCELLED
