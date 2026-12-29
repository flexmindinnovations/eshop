"""Cancels orders that were not paid in time, so their stock can be sold to someone else."""

import logging
import uuid
from datetime import datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.core.config import settings
from app.orders.models import Order, OrderStatus
from app.orders.service import cancel_unpaid_order, lock_order
from app.payments.models import Payment
from app.payments.razorpay_client import RazorpayClient, RazorpayError

logger = logging.getLogger(__name__)


def order_expires_at(order: Order) -> datetime:
    return order.created_at + timedelta(minutes=settings.checkout_expiry_minutes)


async def money_has_arrived(razorpay: RazorpayClient, razorpay_order_id: str) -> bool:
    payments = await razorpay.list_order_payments(razorpay_order_id)
    return any(payment.status in ("authorized", "captured") for payment in payments)


async def cancel_if_still_unpaid(
    session_factory: async_sessionmaker[AsyncSession], order_id: uuid.UUID
) -> bool:
    async with session_factory() as session:
        order = await lock_order(session, order_id)
        # The webhook may have marked the order as paid in the meantime.
        if order is None or order.status != OrderStatus.PENDING_PAYMENT:
            return False
        await cancel_unpaid_order(session, order)
        await session.commit()
    logger.info("Cancelled unpaid order %s and released its stock", order.order_number)
    return True


async def expire_unpaid_orders(
    session_factory: async_sessionmaker[AsyncSession], razorpay: RazorpayClient
) -> int:
    """Cancel every unpaid order past its time limit. Returns how many were cancelled."""
    time_limit = timedelta(minutes=settings.checkout_expiry_minutes)
    async with session_factory() as session:
        rows = (
            await session.execute(
                select(Order.id, Order.order_number, Payment.razorpay_order_id)
                .outerjoin(Payment, Payment.order_id == Order.id)
                .where(
                    Order.status == OrderStatus.PENDING_PAYMENT,
                    Order.created_at < func.now() - time_limit,
                )
                .order_by(Order.created_at)
            )
        ).all()

    cancelled = 0
    for order_id, order_number, razorpay_order_id in rows:
        # Without a Razorpay order the shopper never had anything to pay.
        if razorpay_order_id is not None:
            try:
                has_money = await money_has_arrived(razorpay, razorpay_order_id)
            except RazorpayError as error:
                logger.warning("Kept order %s, Razorpay check failed: %s", order_number, error)
                continue
            if has_money:
                # Only a signed webhook may mark an order as paid, so wait for it.
                logger.error(
                    "Order %s has a payment at Razorpay but no webhook has confirmed it. "
                    "Check the webhook in the Razorpay dashboard.",
                    order_number,
                )
                continue

        if await cancel_if_still_unpaid(session_factory, order_id):
            cancelled += 1
    return cancelled
