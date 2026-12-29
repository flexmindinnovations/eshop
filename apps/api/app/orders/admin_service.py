"""Order lookup and fulfilment for the admin portal.

An order becomes PAID only through the verified Razorpay webhook. Nothing here can do that.
"""

import uuid
from collections import defaultdict

from sqlalchemy import ColumnElement, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.catalog.models import InventoryItem
from app.core.errors import ConflictError, NotFoundError
from app.orders.admin_schemas import (
    AdminOrder,
    AdminOrderItem,
    AdminOrderList,
    AdminOrderQuery,
    AdminOrderRow,
    AdminPayment,
)
from app.orders.models import Order, OrderItem, OrderStatus
from app.orders.service import cancel_unpaid_order, lock_order, release_order_stock
from app.outbox.service import add_event
from app.payments.models import Payment, PaymentStatus

# The largest order number the database column can hold.
MAX_BIGINT = 9_223_372_036_854_775_807


async def list_orders(session: AsyncSession, query: AdminOrderQuery) -> AdminOrderList:
    conditions: list[ColumnElement[bool]] = []
    if query.status is not None:
        conditions.append(Order.status == query.status)
    if query.q is not None:
        text = query.q.strip()
        matches = [Order.customer_email.icontains(text, autoescape=True)]
        # People often copy the number with its "#".
        number = text.removeprefix("#")
        if number.isascii() and number.isdigit() and int(number) <= MAX_BIGINT:
            matches.append(Order.order_number == int(number))
        conditions.append(or_(*matches))

    total = await session.scalar(select(func.count(Order.id)).where(*conditions))

    item_count = (
        select(func.coalesce(func.sum(OrderItem.quantity), 0))
        .where(OrderItem.order_id == Order.id)
        .scalar_subquery()
    )
    rows = await session.execute(
        select(Order, item_count)
        .where(*conditions)
        .order_by(Order.created_at.desc(), Order.id)
        .limit(query.page_size)
        .offset((query.page - 1) * query.page_size)
    )
    return AdminOrderList(
        items=[
            AdminOrderRow(
                id=order.id,
                order_number=order.order_number,
                status=order.status,
                customer_email=order.customer_email,
                item_count=count,
                total_paise=order.total_paise,
                created_at=order.created_at,
            )
            for order, count in rows
        ],
        total=total or 0,
        page=query.page,
        page_size=query.page_size,
    )


async def get_order(session: AsyncSession, order_id: uuid.UUID) -> AdminOrder:
    order = await session.scalar(
        select(Order)
        .where(Order.id == order_id)
        .options(selectinload(Order.items))
        .execution_options(populate_existing=True)
    )
    if order is None:
        raise NotFoundError("Order not found")

    payments = await session.scalars(
        select(Payment).where(Payment.order_id == order_id).order_by(Payment.created_at.desc())
    )
    return AdminOrder(
        id=order.id,
        order_number=order.order_number,
        status=order.status,
        customer_email=order.customer_email,
        customer_phone=order.customer_phone,
        shipping_address=order.shipping_address,
        subtotal_paise=order.subtotal_paise,
        discount_paise=order.discount_paise,
        shipping_paise=order.shipping_paise,
        tax_paise=order.tax_paise,
        total_paise=order.total_paise,
        created_at=order.created_at,
        updated_at=order.updated_at,
        items=[
            AdminOrderItem(
                id=item.id,
                product_name=item.product_name,
                variant_name=item.variant_name,
                sku=item.sku,
                unit_price_paise=item.unit_price_paise,
                quantity=item.quantity,
                line_total_paise=item.line_total_paise,
            )
            for item in sorted(order.items, key=lambda item: item.sku)
        ],
        payments=[
            AdminPayment(
                id=payment.id,
                status=payment.status,
                amount_paise=payment.amount_paise,
                method=payment.method,
                razorpay_payment_id=payment.razorpay_payment_id,
                failure_reason=payment.failure_reason,
                created_at=payment.created_at,
            )
            for payment in payments
        ],
    )


async def lock_order_in_status(
    session: AsyncSession, order_id: uuid.UUID, allowed: list[OrderStatus]
) -> Order:
    """Lock the order until the transaction ends, so two people cannot process it at once."""
    order = await lock_order(session, order_id)
    if order is None:
        raise NotFoundError("Order not found")
    if order.status not in allowed:
        current = order.status.replace("_", " ").lower()
        raise ConflictError(f"This order is {current}, so it cannot be changed this way")
    return order


async def take_reserved_stock(session: AsyncSession, order_id: uuid.UUID) -> None:
    """Remove the order's units from the warehouse count and from the reserved count."""
    items = await session.scalars(select(OrderItem).where(OrderItem.order_id == order_id))
    quantities: dict[uuid.UUID, int] = defaultdict(int)
    for item in items:
        quantities[item.variant_id] += item.quantity

    # Always in the same order, so two orders with the same variants cannot deadlock.
    for variant_id in sorted(quantities):
        quantity = quantities[variant_id]
        changed_id = await session.scalar(
            update(InventoryItem)
            .where(
                InventoryItem.variant_id == variant_id,
                InventoryItem.quantity_reserved >= quantity,
            )
            .values(
                quantity_on_hand=InventoryItem.quantity_on_hand - quantity,
                quantity_reserved=InventoryItem.quantity_reserved - quantity,
            )
            .returning(InventoryItem.id)
            .execution_options(synchronize_session=False)
        )
        if changed_id is None:
            raise ConflictError("The stock held for this order is missing. Check the inventory.")


async def ship_order(session: AsyncSession, order_id: uuid.UUID) -> AdminOrder:
    order = await lock_order_in_status(session, order_id, [OrderStatus.PAID])
    await take_reserved_stock(session, order_id)
    order.status = OrderStatus.SHIPPED
    add_event(session, "order.shipped", "order", order.id, {"order_number": order.order_number})
    await session.commit()
    return await get_order(session, order_id)


async def deliver_order(session: AsyncSession, order_id: uuid.UUID) -> AdminOrder:
    order = await lock_order_in_status(session, order_id, [OrderStatus.SHIPPED])
    order.status = OrderStatus.DELIVERED
    add_event(session, "order.delivered", "order", order.id, {"order_number": order.order_number})
    await session.commit()
    return await get_order(session, order_id)


async def cancel_order(session: AsyncSession, order_id: uuid.UUID) -> AdminOrder:
    """Cancel an order that has not shipped. A paid one is also refunded in full.

    The worker asks Razorpay for the refund. Razorpay's webhook then sets the order to REFUNDED.
    """
    order = await lock_order_in_status(
        session, order_id, [OrderStatus.PENDING_PAYMENT, OrderStatus.PAID]
    )
    if order.status == OrderStatus.PENDING_PAYMENT:
        await cancel_unpaid_order(session, order)
    else:
        payment = await session.scalar(
            select(Payment)
            .where(Payment.order_id == order_id, Payment.status == PaymentStatus.CAPTURED)
            .with_for_update()
        )
        if payment is None:
            raise ConflictError("No captured payment was found, so there is nothing to refund")
        await release_order_stock(session, order)
        order.status = OrderStatus.CANCELLED
        add_event(session, "payment.refund_requested", "payment", payment.id)
    await session.commit()
    return await get_order(session, order_id)
