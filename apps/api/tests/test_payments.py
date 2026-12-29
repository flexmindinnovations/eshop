import asyncio
import uuid

import pytest
from httpx2 import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.core.config import Settings, settings
from app.orders.models import OrderStatus
from app.orders.service import cancel_unpaid_order, lock_order
from app.payments.models import PaymentStatus
from tests.shop import (
    FakeRazorpay,
    add_variant,
    checkout_body,
    load_all,
    post_checkout,
    post_webhook,
    reserved,
)

pytestmark = pytest.mark.anyio

SessionFactory = async_sessionmaker[AsyncSession]


async def start_order(
    client: AsyncClient, session_factory: SessionFactory
) -> tuple[uuid.UUID, dict]:
    variant_id = await add_variant(session_factory)
    response = await post_checkout(client, checkout_body({variant_id: 2}))
    assert response.status_code == 200, response.text
    return variant_id, response.json()


async def test_capture_marks_the_order_paid_once(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    variant_id, checkout = await start_order(shop_client, session_factory)
    payment = razorpay.pay(checkout["razorpay_order_id"])

    # Razorpay sends both events for one payment, may repeat them, and may send them together.
    responses = await asyncio.gather(
        *(post_webhook(shop_client, "payment.captured", payment) for _ in range(5)),
        *(post_webhook(shop_client, "order.paid", payment) for _ in range(5)),
    )

    assert [response.status_code for response in responses] == [204] * 10
    orders, payments, events = await load_all(session_factory)
    assert orders[0].status == OrderStatus.PAID
    assert payments[0].status == PaymentStatus.CAPTURED
    assert payments[0].razorpay_payment_id == "pay_1"
    assert payments[0].method == "upi"
    assert [event.event_type for event in events] == ["order.paid"]
    # Paid stock stays on hold until the order ships.
    assert await reserved(session_factory, variant_id) == 2


async def test_wrong_signatures_are_refused(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    _, checkout = await start_order(shop_client, session_factory)
    payment = razorpay.pay(checkout["razorpay_order_id"])

    wrong_secret = await post_webhook(shop_client, "payment.captured", payment, secret="guess")
    no_signature = await shop_client.post("/payments/razorpay/webhook", content=b"{}")
    odd_signature = await shop_client.post(
        "/payments/razorpay/webhook", content=b"{}", headers={"X-Razorpay-Signature": b"\xe9"}
    )

    assert wrong_secret.status_code == 400
    assert no_signature.status_code == 400
    assert odd_signature.status_code == 400
    orders, _, events = await load_all(session_factory)
    assert orders[0].status == OrderStatus.PENDING_PAYMENT
    assert events == []


async def test_webhooks_are_refused_without_a_real_secret(
    shop_client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    example = Settings(razorpay_webhook_secret="replace_me", razorpay_key_id="rzp_test_replace_me")
    assert example.razorpay_webhook_secret is None
    assert example.razorpay_key_id is None

    monkeypatch.setattr(settings, "razorpay_webhook_secret", None)
    response = await post_webhook(shop_client, "payment.captured", {}, secret="replace_me")
    assert response.status_code == 503


async def test_wrong_amount_does_not_pay_the_order(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    _, checkout = await start_order(shop_client, session_factory)
    payment = {**razorpay.pay(checkout["razorpay_order_id"]), "amount": 100}

    response = await post_webhook(shop_client, "payment.captured", payment)

    assert response.status_code == 204
    orders, _, _ = await load_all(session_factory)
    assert orders[0].status == OrderStatus.PENDING_PAYMENT


async def test_shopper_can_pay_after_a_failed_attempt(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    _, checkout = await start_order(shop_client, session_factory)
    failed = razorpay.pay(checkout["razorpay_order_id"], "pay_1", status="failed")
    authorized = razorpay.pay(checkout["razorpay_order_id"], "pay_2", status="authorized")
    captured = razorpay.pay(checkout["razorpay_order_id"], "pay_2")

    await post_webhook(shop_client, "payment.failed", failed)
    _, payments, _ = await load_all(session_factory)
    assert payments[0].failure_reason == "Payment was declined"

    await post_webhook(shop_client, "payment.captured", captured)
    # These two arrive late and must not undo the capture.
    await post_webhook(shop_client, "payment.authorized", authorized)
    await post_webhook(shop_client, "payment.failed", failed)

    orders, payments, _ = await load_all(session_factory)
    assert orders[0].status == OrderStatus.PAID
    assert payments[0].status == PaymentStatus.CAPTURED
    assert payments[0].razorpay_payment_id == "pay_2"
    assert payments[0].failure_reason is None


async def test_payment_after_cancellation_asks_for_a_refund(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    variant_id, checkout = await start_order(shop_client, session_factory)
    async with session_factory() as session:
        order = await lock_order(session, uuid.UUID(checkout["order_id"]))
        await cancel_unpaid_order(session, order)
        await session.commit()

    await post_webhook(shop_client, "payment.captured", razorpay.pay(checkout["razorpay_order_id"]))

    orders, payments, events = await load_all(session_factory)
    assert orders[0].status == OrderStatus.CANCELLED
    assert payments[0].status == PaymentStatus.CAPTURED
    assert [event.event_type for event in events] == ["payment.refund_requested"]
    assert await reserved(session_factory, variant_id) == 0


async def test_full_refund_releases_unshipped_stock(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    variant_id, checkout = await start_order(shop_client, session_factory)
    payment = razorpay.pay(checkout["razorpay_order_id"])
    await post_webhook(shop_client, "payment.captured", payment)

    await post_webhook(shop_client, "refund.processed", {**payment, "amount_refunded": 100})
    assert (await load_all(session_factory))[0][0].status == OrderStatus.PAID

    refunded = {**payment, "amount_refunded": payment["amount"]}
    await post_webhook(shop_client, "refund.processed", refunded)
    await post_webhook(shop_client, "refund.processed", refunded)

    orders, payments, _ = await load_all(session_factory)
    assert orders[0].status == OrderStatus.REFUNDED
    assert payments[0].status == PaymentStatus.REFUNDED
    assert await reserved(session_factory, variant_id) == 0


async def test_refund_that_arrives_before_its_capture(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    variant_id, checkout = await start_order(shop_client, session_factory)
    payment = razorpay.pay(checkout["razorpay_order_id"])

    refunded = {**payment, "amount_refunded": payment["amount"]}
    await post_webhook(shop_client, "refund.processed", refunded)
    await post_webhook(shop_client, "payment.captured", payment)

    orders, _, events = await load_all(session_factory)
    assert orders[0].status == OrderStatus.REFUNDED
    assert events == []
    assert await reserved(session_factory, variant_id) == 0


async def test_unknown_events_and_orders_are_accepted(shop_client: AsyncClient) -> None:
    """Razorpay switches a webhook off when it keeps failing, so these must succeed."""
    foreign = {
        "id": "pay_9",
        "order_id": "order_of_another_shop",
        "amount": 100,
        "currency": "INR",
        "status": "captured",
    }

    assert (await post_webhook(shop_client, "payment.captured", foreign)).status_code == 204
    assert (await post_webhook(shop_client, "invoice.paid", {})).status_code == 204
