"""What happens to orders and payments when Razorpay reports something.

Webhooks can arrive twice, late or in the wrong order. Each function locks the order, looks at
the current status, and does nothing when the change was already made, so repeats are harmless.
The caller commits.
"""

import hashlib
import hmac
import logging
import uuid
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.orders.models import Order, OrderStatus
from app.orders.service import lock_order, release_order_stock
from app.outbox.service import add_event
from app.payments.models import Payment, PaymentStatus
from app.payments.razorpay_client import RazorpayClient, RazorpayPayment

logger = logging.getLogger(__name__)


def is_valid_signature(body: bytes, signature: str, secret: str) -> bool:
    """Whether Razorpay signed exactly these bytes. Pass the raw body, not re-encoded JSON."""
    expected = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    # compare_digest takes the same time for every wrong value, so it gives nothing away.
    return hmac.compare_digest(expected.encode(), signature.encode())


async def lock_order_and_payment(
    session: AsyncSession, reported: RazorpayPayment
) -> tuple[Order, Payment] | None:
    if reported.order_id is None:
        return None
    order_id = await session.scalar(
        select(Payment.order_id).where(Payment.razorpay_order_id == reported.order_id)
    )
    if order_id is None:
        # The Razorpay account may also be used by something other than this shop.
        logger.warning("Ignored Razorpay payment %s, it is not for our orders", reported.id)
        return None

    order = await lock_order(session, order_id)
    payment = await session.scalar(
        select(Payment)
        .where(Payment.razorpay_order_id == reported.order_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if order is None or payment is None:
        return None
    return order, payment


async def record_authorized(session: AsyncSession, reported: RazorpayPayment) -> None:
    """The bank holds the money but Razorpay has not captured it. The order is not paid yet."""
    found = await lock_order_and_payment(session, reported)
    if found is None:
        return
    _, payment = found
    if payment.status in (PaymentStatus.CREATED, PaymentStatus.FAILED):
        payment.status = PaymentStatus.AUTHORIZED
        payment.razorpay_payment_id = reported.id
        payment.method = reported.method
        payment.failure_reason = None


async def record_failed(session: AsyncSession, reported: RazorpayPayment) -> None:
    """One attempt failed. The order stays open, because the shopper can try again."""
    found = await lock_order_and_payment(session, reported)
    if found is None:
        return
    _, payment = found
    is_current_attempt = payment.razorpay_payment_id == reported.id
    if payment.status in (PaymentStatus.CREATED, PaymentStatus.FAILED) or (
        payment.status == PaymentStatus.AUTHORIZED and is_current_attempt
    ):
        payment.status = PaymentStatus.FAILED
        payment.razorpay_payment_id = reported.id
        payment.method = reported.method
        payment.failure_reason = reported.error_description


async def record_captured(session: AsyncSession, reported: RazorpayPayment) -> None:
    """We have the money. This is the only place that marks an order as PAID."""
    found = await lock_order_and_payment(session, reported)
    if found is None:
        return
    order, payment = found

    if payment.status in (PaymentStatus.CAPTURED, PaymentStatus.REFUNDED):
        if payment.razorpay_payment_id != reported.id:
            logger.error(
                "Order %s was paid twice at Razorpay: %s and %s",
                order.order_number,
                payment.razorpay_payment_id,
                reported.id,
            )
        return

    if reported.amount != payment.amount_paise or reported.currency != payment.currency:
        logger.error(
            "Order %s needs a check: expected %s %s but Razorpay payment %s is for %s %s",
            order.order_number,
            payment.amount_paise,
            payment.currency,
            reported.id,
            reported.amount,
            reported.currency,
        )
        return

    payment.status = PaymentStatus.CAPTURED
    payment.razorpay_payment_id = reported.id
    payment.method = reported.method
    payment.failure_reason = None
    payment.captured_at = datetime.now(UTC)

    if order.status == OrderStatus.PENDING_PAYMENT:
        order.status = OrderStatus.PAID
        add_event(session, "order.paid", "order", order.id, {"order_number": order.order_number})
    else:
        # The order was cancelled and its stock released, so it may already be sold.
        logger.warning("Refunding order %s, paid after it was cancelled", order.order_number)
        add_event(session, "payment.refund_requested", "payment", payment.id)


async def record_refunded(session: AsyncSession, reported: RazorpayPayment) -> None:
    """A refund went through, started by us or in the Razorpay dashboard."""
    found = await lock_order_and_payment(session, reported)
    if found is None:
        return
    order, payment = found

    if payment.status == PaymentStatus.REFUNDED:
        return
    if payment.status == PaymentStatus.CAPTURED and payment.razorpay_payment_id != reported.id:
        logger.warning(
            "Order %s: refund of payment %s, which is not the one that paid for it",
            order.order_number,
            reported.id,
        )
        return
    if (reported.amount_refunded or 0) < reported.amount:
        logger.info("Order %s was partly refunded", order.order_number)
        return

    # This also covers a refund reported before its capture. The late capture is then ignored,
    # because the payment is already REFUNDED.
    payment.status = PaymentStatus.REFUNDED
    payment.razorpay_payment_id = reported.id
    if order.status in (OrderStatus.PENDING_PAYMENT, OrderStatus.PAID):
        # Not shipped yet, so the stock was still on hold for this order.
        await release_order_stock(session, order)
    order.status = OrderStatus.REFUNDED


async def refund_in_full(
    session: AsyncSession, razorpay: RazorpayClient, payment_id: uuid.UUID
) -> None:
    """Send the money back. The refund.processed webhook then sets the status to REFUNDED."""
    payment = await session.get_one(Payment, payment_id)
    if payment.status == PaymentStatus.REFUNDED:
        return
    if payment.status != PaymentStatus.CAPTURED or payment.razorpay_payment_id is None:
        raise ValueError(f"Payment {payment_id} is {payment.status}, so it cannot be refunded")

    current = await razorpay.get_payment(payment.razorpay_payment_id)
    remaining = current.amount - (current.amount_refunded or 0)
    if remaining <= 0:
        return
    await razorpay.refund_payment(
        payment.razorpay_payment_id, remaining, idempotency_key=f"refund-{payment.id}"
    )
