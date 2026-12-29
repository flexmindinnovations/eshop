import uuid
from typing import Any

import pytest
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import (
    Cart,
    CartItem,
    Category,
    InventoryItem,
    Order,
    OrderItem,
    OutboxEvent,
    Payment,
    Product,
    ProductVariant,
    User,
)
from app.orders.models import OrderStatus
from app.outbox.models import OutboxStatus

pytestmark = pytest.mark.anyio


async def add_variant(session: AsyncSession, stock: int = 5) -> ProductVariant:
    category = Category(name="Shirts", slug="shirts")
    session.add(category)
    await session.flush()

    variant = ProductVariant(
        sku="SHIRT-M",
        name="M",
        options={"Size": "M"},
        price_paise=149900,
        inventory_item=InventoryItem(quantity_on_hand=stock),
    )
    session.add(
        Product(
            category_id=category.id, name="Shirt", slug="shirt", brand="Test", variants=[variant]
        )
    )
    await session.flush()
    return variant


def build_order(**overrides: Any) -> Order:
    values: dict[str, Any] = {
        "idempotency_key": str(uuid.uuid4()),
        "customer_email": "asha@example.com",
        "shipping_address": {"city": "Pune", "pincode": "411001"},
        "subtotal_paise": 299800,
        "shipping_paise": 4900,
        "tax_paise": 32646,
        "total_paise": 304700,
    }
    values.update(overrides)
    return Order(**values)


async def test_order_with_items_payment_and_event_is_saved(session: AsyncSession) -> None:
    variant = await add_variant(session)
    order = build_order()
    order.items = [
        OrderItem(
            variant_id=variant.id,
            product_name="Shirt",
            variant_name=variant.name,
            sku=variant.sku,
            unit_price_paise=variant.price_paise,
            quantity=2,
            line_total_paise=299800,
        )
    ]
    session.add(order)
    await session.flush()

    payment = Payment(order_id=order.id, idempotency_key="pay-1", amount_paise=order.total_paise)
    event = OutboxEvent(
        event_type="order.created",
        aggregate_type="order",
        aggregate_id=order.id,
        payload={"order_number": order.order_number},
    )
    session.add_all([payment, event])
    await session.commit()
    session.expunge_all()

    saved = await session.scalar(
        select(Order).where(Order.id == order.id).options(selectinload(Order.items))
    )
    assert saved is not None
    assert saved.status is OrderStatus.PENDING_PAYMENT
    assert saved.order_number >= 100001
    assert saved.items[0].line_total_paise == 299800
    assert event.status is OutboxStatus.PENDING


async def test_updated_at_is_readable_after_an_update(session: AsyncSession) -> None:
    user = User(email="asha@example.com", full_name="Asha")
    session.add(user)
    await session.commit()

    user.full_name = "Asha Rao"
    await session.commit()

    assert user.updated_at >= user.created_at


async def test_database_refuses_to_oversell(session: AsyncSession) -> None:
    variant = await add_variant(session, stock=1)
    reserve_two = (
        update(InventoryItem)
        .where(InventoryItem.variant_id == variant.id)
        .values(quantity_reserved=InventoryItem.quantity_reserved + 2)
    )

    with pytest.raises(IntegrityError, match="ck_inventory_items_reserved_within_on_hand"):
        await session.execute(reserve_two)


async def test_order_total_must_add_up(session: AsyncSession) -> None:
    session.add(build_order(total_paise=1))

    with pytest.raises(IntegrityError, match="ck_orders_total_adds_up"):
        await session.flush()


async def test_unknown_status_is_rejected(session: AsyncSession) -> None:
    order = build_order()
    session.add(order)
    await session.flush()

    connection = await session.connection()
    with pytest.raises(IntegrityError, match="ck_orders_status"):
        await connection.exec_driver_sql("UPDATE orders SET status = 'LOST'")


async def test_idempotency_key_blocks_a_second_order(session: AsyncSession) -> None:
    session.add(build_order(idempotency_key="checkout-1"))
    await session.flush()
    session.add(build_order(idempotency_key="checkout-1"))

    with pytest.raises(IntegrityError, match="uq_orders_idempotency_key"):
        await session.flush()


async def test_email_is_unique_regardless_of_case(session: AsyncSession) -> None:
    session.add(User(email="asha@example.com", full_name="Asha"))
    await session.flush()
    session.add(User(email="Asha@Example.com", full_name="Someone else"))

    with pytest.raises(IntegrityError, match="uq_users_email_lower"):
        await session.flush()


async def test_user_has_only_one_active_cart(session: AsyncSession) -> None:
    variant = await add_variant(session)
    user = User(email="asha@example.com", full_name="Asha")
    session.add(user)
    await session.flush()

    session.add(Cart(user_id=user.id, items=[CartItem(variant_id=variant.id, quantity=1)]))
    await session.flush()
    session.add(Cart(user_id=user.id))

    with pytest.raises(IntegrityError, match="uq_carts_one_active_per_user"):
        await session.flush()


async def test_deleting_a_product_removes_its_variants_and_stock(session: AsyncSession) -> None:
    variant = await add_variant(session)
    product = await session.get_one(Product, variant.product_id)

    await session.delete(product)
    await session.commit()

    assert await session.scalar(select(ProductVariant.id)) is None
    assert await session.scalar(select(InventoryItem.id)) is None
