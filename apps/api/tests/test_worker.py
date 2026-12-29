import asyncio
import json
import uuid
from dataclasses import dataclass
from datetime import timedelta

import httpx2
import pytest
from httpx2 import AsyncClient
from pydantic import SecretStr
from sqlalchemy import func, update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.catalog.models import Product, ProductStatus, ProductVariant
from app.catalog.search_index import SearchClient
from app.notifications.order_emails import format_inr
from app.orders.expiry import expire_unpaid_orders
from app.orders.models import Order, OrderStatus
from app.outbox.handlers import WorkerServices
from app.outbox.models import OutboxEvent, OutboxStatus
from app.outbox.service import add_event
from app.outbox.worker import MAX_ATTEMPTS, process_next_event, retry_delay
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


class FakeMailer:
    def __init__(self) -> None:
        self.sent: list[tuple[str, str, str]] = []
        self.is_down = False

    async def send(self, to: str, subject: str, text: str) -> None:
        # Gives other workers a chance to run while this one holds its event.
        await asyncio.sleep(0.01)
        if self.is_down:
            raise ConnectionRefusedError("mail server is down")
        self.sent.append((to, subject, text))


@dataclass
class Worker:
    services: WorkerServices
    mailer: FakeMailer
    search_requests: list[httpx2.Request]


@pytest.fixture
def worker(razorpay: FakeRazorpay) -> Worker:
    search_requests: list[httpx2.Request] = []

    def answer_search(request: httpx2.Request) -> httpx2.Response:
        search_requests.append(request)
        return httpx2.Response(202, json={})

    mailer = FakeMailer()
    search_http = httpx2.AsyncClient(transport=httpx2.MockTransport(answer_search))
    services = WorkerServices(
        mailer=mailer,
        razorpay=razorpay.client(),
        search=SearchClient(search_http, "http://search", SecretStr("key")),
    )
    return Worker(services, mailer, search_requests)


async def make_orders_old(session_factory: SessionFactory) -> None:
    async with session_factory() as session:
        await session.execute(update(Order).values(created_at=func.now() - timedelta(hours=2)))
        await session.commit()


async def pay_for_order(
    client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay, payment_id: str
) -> None:
    variant_id = await add_variant(session_factory)
    checkout = (await post_checkout(client, checkout_body({variant_id: 1}))).json()
    payment = razorpay.pay(checkout["razorpay_order_id"], payment_id)
    response = await post_webhook(client, "payment.captured", payment)
    assert response.status_code == 204


async def test_paid_order_gets_one_confirmation_email(
    shop_client: AsyncClient,
    session_factory: SessionFactory,
    razorpay: FakeRazorpay,
    worker: Worker,
) -> None:
    await pay_for_order(shop_client, session_factory, razorpay, "pay_1")

    assert await process_next_event(session_factory, worker.services) is True
    assert await process_next_event(session_factory, worker.services) is False

    [(to, subject, text)] = worker.mailer.sent
    assert to == "asha@example.com"
    assert "confirmed" in subject
    assert "1 x Shirt (M): ₹1,499.00" in text
    _, _, events = await load_all(session_factory)
    assert events[0].status == OutboxStatus.PROCESSED
    assert events[0].processed_at is not None


async def test_parallel_workers_share_events_without_repeating_any(
    shop_client: AsyncClient,
    session_factory: SessionFactory,
    razorpay: FakeRazorpay,
    worker: Worker,
) -> None:
    for number in range(4):
        await pay_for_order(shop_client, session_factory, razorpay, f"pay_{number}")

    results = await asyncio.gather(
        *(process_next_event(session_factory, worker.services) for _ in range(4))
    )

    assert results == [True] * 4
    assert len({subject for _, subject, _ in worker.mailer.sent}) == 4


async def test_failed_event_is_delayed_and_finally_given_up(
    shop_client: AsyncClient,
    session_factory: SessionFactory,
    razorpay: FakeRazorpay,
    worker: Worker,
) -> None:
    await pay_for_order(shop_client, session_factory, razorpay, "pay_1")
    worker.mailer.is_down = True

    assert await process_next_event(session_factory, worker.services) is True
    # The retry is in the future, so there is nothing to do now.
    assert await process_next_event(session_factory, worker.services) is False
    _, _, [event] = await load_all(session_factory)
    assert event.status == OutboxStatus.PENDING
    assert event.attempts == 1
    assert "mail server is down" in event.last_error

    async with session_factory() as session:
        await session.execute(
            update(OutboxEvent).values(attempts=MAX_ATTEMPTS - 1, available_at=func.now())
        )
        await session.commit()
    await process_next_event(session_factory, worker.services)
    _, _, [event] = await load_all(session_factory)
    assert event.status == OutboxStatus.FAILED


async def test_unknown_event_type_is_kept_for_a_retry(
    session_factory: SessionFactory, worker: Worker
) -> None:
    async with session_factory() as session:
        add_event(session, "order.teleported", "order", uuid.uuid4())
        await session.commit()

    await process_next_event(session_factory, worker.services)

    _, _, [event] = await load_all(session_factory)
    assert event.status == OutboxStatus.PENDING
    assert "No handler" in event.last_error


def test_retry_delay_doubles_up_to_an_hour() -> None:
    assert retry_delay(1) == timedelta(seconds=30)
    assert retry_delay(2) == timedelta(minutes=1)
    assert retry_delay(MAX_ATTEMPTS) == timedelta(hours=1)


async def test_unpaid_orders_expire_and_a_late_payment_is_refunded_once(
    shop_client: AsyncClient,
    session_factory: SessionFactory,
    razorpay: FakeRazorpay,
    worker: Worker,
) -> None:
    variant_id = await add_variant(session_factory)
    key = str(uuid.uuid4())
    body = checkout_body({variant_id: 2})
    checkout = (await post_checkout(shop_client, body, key)).json()

    assert await expire_unpaid_orders(session_factory, razorpay.client()) == 0
    await make_orders_old(session_factory)
    assert await expire_unpaid_orders(session_factory, razorpay.client()) == 1
    assert await expire_unpaid_orders(session_factory, razorpay.client()) == 0
    assert await reserved(session_factory, variant_id) == 0

    repeated = await post_checkout(shop_client, body, key)
    assert repeated.json()["detail"]["code"] == "CHECKOUT_EXPIRED"

    payment = razorpay.pay(checkout["razorpay_order_id"])
    await post_webhook(shop_client, "payment.captured", payment)
    await process_next_event(session_factory, worker.services)
    # Pretend the worker stopped before it saved its progress, so the event runs again.
    async with session_factory() as session:
        await session.execute(update(OutboxEvent).values(status=OutboxStatus.PENDING))
        await session.commit()
    await process_next_event(session_factory, worker.services)

    assert razorpay.refunds == [{"payment_id": "pay_1", "amount": payment["amount"]}]


async def test_order_with_money_at_razorpay_does_not_expire(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    variant_id = await add_variant(session_factory)
    checkout = (await post_checkout(shop_client, checkout_body({variant_id: 1}))).json()
    await make_orders_old(session_factory)

    razorpay.is_down = True
    assert await expire_unpaid_orders(session_factory, razorpay.client()) == 0
    razorpay.is_down = False
    razorpay.pay(checkout["razorpay_order_id"])
    assert await expire_unpaid_orders(session_factory, razorpay.client()) == 0

    orders, _, _ = await load_all(session_factory)
    assert orders[0].status == OrderStatus.PENDING_PAYMENT


async def test_changed_product_is_indexed_and_hidden_product_removed(
    session_factory: SessionFactory, worker: Worker
) -> None:
    variant_id = await add_variant(session_factory)
    async with session_factory() as session:
        variant = await session.get_one(ProductVariant, variant_id)
        product_id = variant.product_id
        add_event(session, "product.changed", "product", product_id)
        await session.commit()
    await process_next_event(session_factory, worker.services)

    async with session_factory() as session:
        product = await session.get_one(Product, product_id)
        product.status = ProductStatus.ARCHIVED
        add_event(session, "product.changed", "product", product_id)
        await session.commit()
    await process_next_event(session_factory, worker.services)

    saved, removed = worker.search_requests
    assert json.loads(saved.content)[0]["name"] == "Shirt"
    assert removed.method == "DELETE"
    assert removed.url.path.endswith(str(product_id))


def test_prices_use_indian_grouping() -> None:
    assert format_inr(5) == "₹0.05"
    assert format_inr(149900) == "₹1,499.00"
    assert format_inr(1234567800) == "₹1,23,45,678.00"
