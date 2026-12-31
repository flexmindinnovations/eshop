"""Tests for the admin endpoints: who gets in, products, stock and order fulfilment."""

import uuid
from collections.abc import AsyncIterator

import pytest
from httpx2 import ASGITransport, AsyncClient
from pydantic import SecretStr, ValidationError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.dependencies import require_staff
from app.auth.schemas import StaffUser
from app.catalog.models import Category, InventoryItem, Product, ProductStatus, ProductVariant
from app.core.config import Settings, settings
from app.core.database import get_session
from app.main import app
from app.orders.models import Order, OrderItem, OrderStatus
from app.outbox.models import OutboxEvent
from app.payments.models import Payment, PaymentStatus
from app.users.models import UserRole

pytestmark = pytest.mark.anyio

DEV_TOKEN = "test-token-that-is-long-enough-for-the-setting"


@pytest.fixture
async def anonymous_client(session: AsyncSession) -> AsyncIterator[AsyncClient]:
    app.dependency_overrides[get_session] = lambda: session
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client
    app.dependency_overrides.clear()


def sign_in(role: UserRole) -> None:
    app.dependency_overrides[require_staff] = lambda: StaffUser(name="Test", role=role)


@pytest.fixture
async def client(anonymous_client: AsyncClient) -> AsyncClient:
    """A client signed in as an admin."""
    sign_in(UserRole.ADMIN)
    return anonymous_client


@pytest.fixture
async def variant(session: AsyncSession) -> ProductVariant:
    """An active shirt with 5 units, 2 of them reserved."""
    category = Category(name="Shirts", slug="shirts")
    session.add(category)
    await session.flush()
    variant = ProductVariant(
        sku="SHIRT-M",
        name="M",
        options={"Size": "M"},
        price_paise=149900,
        inventory_item=InventoryItem(quantity_on_hand=5, quantity_reserved=2),
    )
    session.add(
        Product(
            category_id=category.id,
            name="Shirt",
            slug="shirt",
            brand="Test",
            status=ProductStatus.ACTIVE,
            variants=[variant],
        )
    )
    await session.commit()
    # Detach it, so that a rollback inside the API does not expire the test's copy.
    session.expunge_all()
    return variant


async def add_order(session: AsyncSession, variant: ProductVariant, status: OrderStatus) -> Order:
    order = Order(
        idempotency_key=str(uuid.uuid4()),
        status=status,
        customer_email="asha@example.com",
        shipping_address={"city": "Pune", "pincode": "411001"},
        subtotal_paise=299800,
        total_paise=299800,
        items=[
            OrderItem(
                variant_id=variant.id,
                product_name="Shirt",
                variant_name="M",
                sku="SHIRT-M",
                unit_price_paise=149900,
                quantity=2,
                line_total_paise=299800,
            )
        ],
    )
    session.add(order)
    await session.commit()
    session.expunge_all()
    return order


async def stock_of(session: AsyncSession, variant: ProductVariant) -> tuple[int, int]:
    row = await session.execute(
        select(InventoryItem.quantity_on_hand, InventoryItem.quantity_reserved).where(
            InventoryItem.variant_id == variant.id
        )
    )
    return tuple(row.one())


async def event_types(session: AsyncSession) -> list[str]:
    return list(await session.scalars(select(OutboxEvent.event_type)))


def variant_body(**overrides: object) -> dict:
    body = {
        "sku": "SHIRT-L",
        "options": {"Colour": "Navy", "Size": "L"},
        "price_paise": 149900,
        "compare_at_price_paise": None,
        "is_active": True,
    }
    return body | overrides


# ---------- Access ----------


def admin_operations() -> list[tuple[str, str]]:
    paths = app.openapi()["paths"]
    return [
        (method.upper(), path.replace("{", "").replace("}", ""))
        for path, methods in paths.items()
        if path.startswith("/admin")
        for method in methods
    ]


async def test_every_admin_endpoint_is_closed_without_a_token(
    anonymous_client: AsyncClient,
) -> None:
    operations = admin_operations()
    assert len(operations) >= 12

    for method, path in operations:
        response = await anonymous_client.request(method, path)
        assert response.status_code == 401, f"{method} {path} is open"


@pytest.mark.parametrize("token", ["", "x", "anything-at-all"])
async def test_no_token_works_while_the_setting_is_empty(
    anonymous_client: AsyncClient, monkeypatch: pytest.MonkeyPatch, token: str
) -> None:
    monkeypatch.setattr(settings, "admin_dev_token", SecretStr(""))
    response = await anonymous_client.get("/admin/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401


async def test_dev_token_signs_in(
    anonymous_client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(settings, "admin_dev_token", SecretStr(DEV_TOKEN))

    right = await anonymous_client.get(
        "/admin/me", headers={"Authorization": f"Bearer {DEV_TOKEN}"}
    )
    wrong = await anonymous_client.get("/admin/me", headers={"Authorization": "Bearer wrong"})

    assert right.status_code == 200
    assert right.json()["role"] == "ADMIN"
    assert wrong.status_code == 401


def test_short_dev_token_is_refused() -> None:
    with pytest.raises(ValidationError, match="at least 32 characters"):
        Settings(admin_dev_token=SecretStr("short"))


async def test_customers_are_refused(
    anonymous_client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def authenticate_customer(_token: str) -> StaffUser:
        return StaffUser(name="Asha", role=UserRole.CUSTOMER)

    monkeypatch.setattr("app.auth.dependencies.authenticate_staff", authenticate_customer)
    response = await anonymous_client.get("/admin/orders", headers={"Authorization": "Bearer x"})
    assert response.status_code == 403


async def test_staff_can_adjust_stock_but_not_change_prices(
    anonymous_client: AsyncClient, variant: ProductVariant
) -> None:
    sign_in(UserRole.STAFF)

    price = await anonymous_client.put(f"/admin/variants/{variant.id}", json=variant_body())
    stock = await anonymous_client.post(
        f"/admin/inventory/{variant.id}/adjustments", json={"change": 1}
    )

    assert price.status_code == 403
    assert stock.status_code == 200


# ---------- Products ----------


async def test_create_and_edit_a_product(
    client: AsyncClient, session: AsyncSession, variant: ProductVariant
) -> None:
    product = await session.get_one(Product, variant.product_id)
    body = {
        "category_id": str(product.category_id),
        "name": "  Linen shirt  ",
        "slug": "linen-shirt",
        "brand": "Test",
        "description": "",
        "status": "DRAFT",
    }
    created = await client.post("/admin/products", json=body)
    assert created.status_code == 201, created.text
    assert created.json()["name"] == "Linen shirt"

    product_url = f"/admin/products/{created.json()['id']}"
    added = await client.post(f"{product_url}/variants", json=variant_body())
    assert added.status_code == 201, added.text
    assert added.json()["variants"][0]["name"] == "Navy / L"
    assert added.json()["variants"][0]["quantity_on_hand"] == 0

    updated = await client.put(product_url, json=body | {"status": "ACTIVE"})
    assert updated.json()["status"] == "ACTIVE"
    assert len(updated.json()["variants"]) == 1
    assert await event_types(session) == ["product.changed"] * 3


async def test_duplicates_are_explained(client: AsyncClient, variant: ProductVariant) -> None:
    categories = await client.get("/admin/categories")
    product = {
        "category_id": categories.json()[0]["id"],
        "name": "Shirt",
        "slug": "shirt",
        "brand": "Test",
        "description": "",
        "status": "DRAFT",
    }
    same_slug = await client.post("/admin/products", json=product)
    same_sku = await client.post(
        f"/admin/products/{variant.product_id}/variants", json=variant_body(sku="SHIRT-M")
    )
    no_category = await client.post(
        "/admin/products", json=product | {"slug": "other", "category_id": str(uuid.uuid4())}
    )

    assert (same_slug.status_code, same_sku.status_code, no_category.status_code) == (409, 409, 409)
    assert "web address" in same_slug.json()["detail"]
    assert "SKU" in same_sku.json()["detail"]
    assert "category" in no_category.json()["detail"]


@pytest.mark.parametrize(
    "overrides",
    [
        {"price_paise": 0},
        {"compare_at_price_paise": 149900},
        {"sku": "   "},
        {"sku": "A\x00B"},
        {"options": {"Size": ""}},
    ],
)
async def test_invalid_variants_are_refused(
    client: AsyncClient, variant: ProductVariant, overrides: dict
) -> None:
    response = await client.put(f"/admin/variants/{variant.id}", json=variant_body(**overrides))
    assert response.status_code == 422


async def test_product_list_searches_by_sku_and_counts_stock(
    client: AsyncClient, variant: ProductVariant
) -> None:
    found = (await client.get("/admin/products", params={"q": "shirt-m"})).json()
    archived = (await client.get("/admin/products", params={"status": "ARCHIVED"})).json()

    assert found["total"] == 1
    assert found["items"][0]["available_quantity"] == 3
    assert archived["total"] == 0


async def test_unknown_records_give_404(client: AsyncClient) -> None:
    missing = uuid.uuid4()
    assert (await client.get(f"/admin/products/{missing}")).status_code == 404
    assert (await client.get(f"/admin/orders/{missing}")).status_code == 404
    assert (await client.post(f"/admin/orders/{missing}/ship")).status_code == 404
    adjusted = await client.post(f"/admin/inventory/{missing}/adjustments", json={"change": 1})
    assert adjusted.status_code == 404


# ---------- Stock ----------


async def test_stock_can_be_removed_down_to_the_reserved_units(
    client: AsyncClient, session: AsyncSession, variant: ProductVariant
) -> None:
    url = f"/admin/inventory/{variant.id}/adjustments"

    too_much = await client.post(url, json={"change": -4})
    assert too_much.status_code == 409
    assert await stock_of(session, variant) == (5, 2)

    allowed = await client.post(url, json={"change": -3})
    assert allowed.json()["available_quantity"] == 0
    assert allowed.json()["level"] == "out"
    assert await stock_of(session, variant) == (2, 2)

    assert (await client.post(url, json={"change": 0})).status_code == 422


async def test_variant_without_a_stock_row_can_get_stock(
    client: AsyncClient, session: AsyncSession, variant: ProductVariant
) -> None:
    bare = ProductVariant(
        product_id=variant.product_id, sku="BARE", name="Bare", options={}, price_paise=100
    )
    session.add(bare)
    await session.commit()

    out = (await client.get("/admin/inventory", params={"level": "out"})).json()
    assert [item["sku"] for item in out["items"]] == ["BARE"]

    response = await client.post(f"/admin/inventory/{bare.id}/adjustments", json={"change": 10})
    assert response.json()["quantity_on_hand"] == 10
    assert response.json()["level"] is None


async def test_low_stock_filter(client: AsyncClient, variant: ProductVariant) -> None:
    low = (await client.get("/admin/inventory", params={"level": "low"})).json()
    out = (await client.get("/admin/inventory", params={"level": "out"})).json()
    assert [item["sku"] for item in low["items"]] == ["SHIRT-M"]
    assert out["total"] == 0


# ---------- Orders ----------


async def test_orders_are_found_by_number_and_email(
    client: AsyncClient, session: AsyncSession, variant: ProductVariant
) -> None:
    order = await add_order(session, variant, OrderStatus.PAID)

    for text in [str(order.order_number), f"#{order.order_number}", "ASHA@"]:
        body = (await client.get("/admin/orders", params={"q": text})).json()
        assert [item["id"] for item in body["items"]] == [str(order.id)], text
        assert body["items"][0]["item_count"] == 2

    huge = await client.get("/admin/orders", params={"q": "9" * 40})
    assert huge.json()["total"] == 0


async def test_shipping_takes_the_units_out_of_stock_once(
    client: AsyncClient, session: AsyncSession, variant: ProductVariant
) -> None:
    order = await add_order(session, variant, OrderStatus.PAID)

    shipped = await client.post(f"/admin/orders/{order.id}/ship")
    again = await client.post(f"/admin/orders/{order.id}/ship")

    assert shipped.json()["status"] == "SHIPPED"
    assert again.status_code == 409
    assert await stock_of(session, variant) == (3, 0)

    delivered = await client.post(f"/admin/orders/{order.id}/deliver")
    assert delivered.json()["status"] == "DELIVERED"
    assert await event_types(session) == ["order.shipped", "order.delivered"]


@pytest.mark.parametrize(
    "status", [OrderStatus.PENDING_PAYMENT, OrderStatus.CANCELLED, OrderStatus.REFUNDED]
)
async def test_only_paid_orders_ship(
    client: AsyncClient, session: AsyncSession, variant: ProductVariant, status: OrderStatus
) -> None:
    order = await add_order(session, variant, status)

    ship = await client.post(f"/admin/orders/{order.id}/ship")
    deliver = await client.post(f"/admin/orders/{order.id}/deliver")

    assert (ship.status_code, deliver.status_code) == (409, 409)
    assert await stock_of(session, variant) == (5, 2)
    assert await event_types(session) == []


async def test_order_does_not_ship_when_its_stock_is_missing(
    client: AsyncClient, session: AsyncSession, variant: ProductVariant
) -> None:
    order = await add_order(session, variant, OrderStatus.PAID)
    stock = await session.scalar(
        select(InventoryItem).where(InventoryItem.variant_id == variant.id)
    )
    stock.quantity_reserved = 1
    await session.commit()

    response = await client.post(f"/admin/orders/{order.id}/ship")

    assert response.status_code == 409
    # In the running API the request's session closes here, which rolls back.
    await session.rollback()
    assert await stock_of(session, variant) == (5, 1)
    unchanged = await client.get(f"/admin/orders/{order.id}")
    assert unchanged.json()["status"] == "PAID"


async def test_cancelling_an_unpaid_order_releases_its_stock(
    client: AsyncClient, session: AsyncSession, variant: ProductVariant
) -> None:
    order = await add_order(session, variant, OrderStatus.PENDING_PAYMENT)

    cancelled = await client.post(f"/admin/orders/{order.id}/cancel")
    again = await client.post(f"/admin/orders/{order.id}/cancel")

    assert cancelled.json()["status"] == "CANCELLED"
    assert again.status_code == 409
    assert await stock_of(session, variant) == (5, 0)
    assert await event_types(session) == []


async def test_cancelling_a_paid_order_requests_one_refund(
    client: AsyncClient, session: AsyncSession, variant: ProductVariant
) -> None:
    order = await add_order(session, variant, OrderStatus.PAID)
    payment = Payment(
        order_id=order.id,
        idempotency_key="pay-1",
        status=PaymentStatus.CAPTURED,
        amount_paise=order.total_paise,
    )
    session.add(payment)
    await session.commit()

    cancelled = await client.post(f"/admin/orders/{order.id}/cancel")
    again = await client.post(f"/admin/orders/{order.id}/cancel")

    assert cancelled.json()["status"] == "CANCELLED"
    assert again.status_code == 409
    assert await stock_of(session, variant) == (5, 0)
    event = (await session.scalars(select(OutboxEvent))).one()
    assert (event.event_type, event.aggregate_id) == ("payment.refund_requested", payment.id)


async def test_paid_order_without_a_payment_is_not_cancelled(
    client: AsyncClient, session: AsyncSession, variant: ProductVariant
) -> None:
    order = await add_order(session, variant, OrderStatus.PAID)
    response = await client.post(f"/admin/orders/{order.id}/cancel")
    assert response.status_code == 409
    assert await stock_of(session, variant) == (5, 2)


@pytest.mark.parametrize("status", [OrderStatus.SHIPPED, OrderStatus.DELIVERED])
async def test_shipped_orders_cannot_be_cancelled(
    client: AsyncClient, session: AsyncSession, variant: ProductVariant, status: OrderStatus
) -> None:
    order = await add_order(session, variant, status)
    assert (await client.post(f"/admin/orders/{order.id}/cancel")).status_code == 409


async def test_only_an_admin_can_cancel(
    anonymous_client: AsyncClient, session: AsyncSession, variant: ProductVariant
) -> None:
    order = await add_order(session, variant, OrderStatus.PENDING_PAYMENT)
    sign_in(UserRole.STAFF)
    assert (await anonymous_client.post(f"/admin/orders/{order.id}/cancel")).status_code == 403
