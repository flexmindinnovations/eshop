"""A small shop for the checkout, payment and worker tests, with a fake Razorpay."""

import hashlib
import hmac
import json
import uuid
from typing import Any

import httpx2
from pydantic import SecretStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.catalog.models import Category, InventoryItem, Product, ProductStatus, ProductVariant
from app.orders.models import Order
from app.outbox.models import OutboxEvent
from app.payments.models import Payment
from app.payments.razorpay_client import RazorpayClient

WEBHOOK_SECRET = "webhook-secret-for-tests"
PRICE_PAISE = 149900


class FakeRazorpay:
    """Behaves like the parts of Razorpay's API that we use, including the duplicate check."""

    def __init__(self) -> None:
        self.orders: dict[str, dict[str, Any]] = {}
        self.payments: dict[str, dict[str, Any]] = {}
        self.refunds: list[dict[str, Any]] = []
        # Creates the order but loses the answer, like a dropped connection.
        self.lose_next_answer = False
        self.is_down = False

    def handle(self, request: httpx2.Request) -> httpx2.Response:
        if self.is_down:
            raise httpx2.ConnectError("down", request=request)
        path = request.url.path.removeprefix("/v1")

        if request.method == "POST" and path == "/orders":
            order = json.loads(request.content)
            if any(saved["receipt"] == order["receipt"] for saved in self.orders.values()):
                return httpx2.Response(400, json={"error": {"description": "Duplicate request"}})
            order["id"] = f"order_{len(self.orders) + 1}"
            self.orders[order["id"]] = order
            if self.lose_next_answer:
                self.lose_next_answer = False
                raise httpx2.ReadTimeout("lost", request=request)
            return httpx2.Response(200, json=order)

        if request.method == "GET" and path == "/orders":
            receipt = request.url.params["receipt"]
            items = [order for order in self.orders.values() if order["receipt"] == receipt]
            return httpx2.Response(200, json={"items": items})

        if request.method == "GET" and path.endswith("/payments"):
            order_id = path.split("/")[2]
            items = [item for item in self.payments.values() if item["order_id"] == order_id]
            return httpx2.Response(200, json={"items": items})

        if request.method == "POST" and path.endswith("/refund"):
            payment = self.payments[path.split("/")[2]]
            refund = json.loads(request.content)
            payment["amount_refunded"] += refund["amount"]
            self.refunds.append({"payment_id": payment["id"], **refund})
            return httpx2.Response(200, json={"id": "rfnd_1"})

        if request.method == "GET" and path.startswith("/payments/"):
            return httpx2.Response(200, json=self.payments[path.split("/")[2]])

        return httpx2.Response(404)

    def client(self) -> RazorpayClient:
        http = httpx2.AsyncClient(transport=httpx2.MockTransport(self.handle))
        return RazorpayClient(http, "rzp_test_key", SecretStr("key-secret"))

    def pay(
        self, order_id: str, payment_id: str = "pay_1", status: str = "captured"
    ) -> dict[str, Any]:
        """A shopper pays. Returns the payment as Razorpay would report it."""
        payment = {
            "id": payment_id,
            "order_id": order_id,
            "amount": self.orders[order_id]["amount"],
            "currency": "INR",
            "status": status,
            "method": "upi",
            "amount_refunded": 0,
            "error_description": "Payment was declined" if status == "failed" else None,
        }
        self.payments[payment_id] = payment
        return payment


async def add_variant(
    session_factory: async_sessionmaker[AsyncSession], stock: int = 5
) -> uuid.UUID:
    suffix = uuid.uuid4().hex[:8]
    async with session_factory() as session:
        variant = ProductVariant(
            sku=f"SHIRT-{suffix}",
            name="M",
            options={"Size": "M"},
            price_paise=PRICE_PAISE,
            inventory_item=InventoryItem(quantity_on_hand=stock),
        )
        product = Product(
            category=Category(name="Shirts", slug=f"shirts-{suffix}"),
            name="Shirt",
            slug=f"shirt-{suffix}",
            brand="Test",
            status=ProductStatus.ACTIVE,
            variants=[variant],
        )
        session.add(product)
        await session.commit()
        return variant.id


def checkout_body(quantities: dict[uuid.UUID, int], **overrides: Any) -> dict[str, Any]:
    body: dict[str, Any] = {
        "items": [
            {"variant_id": str(variant_id), "quantity": quantity}
            for variant_id, quantity in quantities.items()
        ],
        "email": "asha@example.com",
        "phone": "9876543210",
        "shipping_address": {
            "full_name": "Asha Rao",
            "line1": "12 MG Road",
            "city": "Pune",
            "state": "Maharashtra",
            "pincode": "411001",
        },
        "expected_total_paise": PRICE_PAISE * sum(quantities.values()),
    }
    body.update(overrides)
    return body


async def post_checkout(
    client: httpx2.AsyncClient, body: dict[str, Any], key: str | None = None
) -> httpx2.Response:
    headers = {"Idempotency-Key": key or str(uuid.uuid4())}
    return await client.post("/checkout", json=body, headers=headers)


async def post_webhook(
    client: httpx2.AsyncClient,
    event: str,
    payment: dict[str, Any],
    secret: str = WEBHOOK_SECRET,
) -> httpx2.Response:
    body = json.dumps({"event": event, "payload": {"payment": {"entity": payment}}}).encode()
    signature = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    return await client.post(
        "/payments/razorpay/webhook", content=body, headers={"X-Razorpay-Signature": signature}
    )


async def reserved(session_factory: async_sessionmaker[AsyncSession], variant_id: uuid.UUID) -> int:
    async with session_factory() as session:
        stock = await session.scalar(
            select(InventoryItem).where(InventoryItem.variant_id == variant_id)
        )
        return stock.quantity_reserved


async def load_all(
    session_factory: async_sessionmaker[AsyncSession],
) -> tuple[list[Order], list[Payment], list[OutboxEvent]]:
    async with session_factory() as session:
        orders = list(await session.scalars(select(Order)))
        payments = list(await session.scalars(select(Payment)))
        events = list(await session.scalars(select(OutboxEvent)))
    return orders, payments, events
