import asyncio
import uuid

import pytest
from httpx2 import AsyncClient, Response
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.main import app
from app.payments.razorpay_client import RazorpayClient, get_razorpay_client
from tests.shop import (
    PRICE_PAISE,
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


async def test_checkout_reserves_stock_and_creates_a_razorpay_order(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    variant_id = await add_variant(session_factory)

    response = await post_checkout(shop_client, checkout_body({variant_id: 2}))

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["status"] == "PENDING_PAYMENT"
    assert body["amount_paise"] == 2 * PRICE_PAISE
    assert body["razorpay_key_id"] == "rzp_test_key"
    assert razorpay.orders[body["razorpay_order_id"]]["amount"] == 2 * PRICE_PAISE
    assert await reserved(session_factory, variant_id) == 2

    status = await shop_client.get(f"/checkout/orders/{body['order_id']}")
    assert status.json()["status"] == "PENDING_PAYMENT"


async def test_repeated_request_returns_the_same_order(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    variant_id = await add_variant(session_factory)
    key = str(uuid.uuid4())

    first = await post_checkout(shop_client, checkout_body({variant_id: 1}), key)
    second = await post_checkout(shop_client, checkout_body({variant_id: 1}), key)

    assert first.json() == second.json()
    assert len(razorpay.orders) == 1
    assert await reserved(session_factory, variant_id) == 1


async def test_parallel_requests_with_one_key_create_one_order(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    variant_id = await add_variant(session_factory)
    key = str(uuid.uuid4())

    responses = await asyncio.gather(
        *(post_checkout(shop_client, checkout_body({variant_id: 1}), key) for _ in range(8))
    )

    assert [response.status_code for response in responses] == [200] * 8
    assert len({response.json()["razorpay_order_id"] for response in responses}) == 1
    orders, payments, _ = await load_all(session_factory)
    assert len(orders) == len(payments) == len(razorpay.orders) == 1
    assert await reserved(session_factory, variant_id) == 1


async def test_parallel_shoppers_cannot_oversell(
    shop_client: AsyncClient, session_factory: SessionFactory
) -> None:
    first_id = await add_variant(session_factory, stock=3)
    second_id = await add_variant(session_factory, stock=3)
    # Half of the carts list the variants in the other order, which would deadlock without sorting.
    carts = [{first_id: 1, second_id: 1}, {second_id: 1, first_id: 1}] * 5

    responses = await asyncio.gather(
        *(post_checkout(shop_client, checkout_body(cart)) for cart in carts)
    )

    codes = [response.status_code for response in responses]
    assert sorted(codes) == [200] * 3 + [409] * 7
    assert await reserved(session_factory, first_id) == 3
    assert await reserved(session_factory, second_id) == 3


async def test_sold_out_line_is_named_and_nothing_stays_reserved(
    shop_client: AsyncClient, session_factory: SessionFactory
) -> None:
    plenty = await add_variant(session_factory, stock=5)
    scarce = await add_variant(session_factory, stock=1)

    response = await post_checkout(shop_client, checkout_body({plenty: 2, scarce: 2}))

    assert response.status_code == 409
    detail = response.json()["detail"]
    assert detail["code"] == "OUT_OF_STOCK"
    assert detail["variant_ids"] == [str(scarce)]
    assert await reserved(session_factory, plenty) == 0
    assert (await load_all(session_factory))[0] == []


async def test_retry_after_a_lost_answer_uses_the_same_razorpay_order(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    variant_id = await add_variant(session_factory)
    key = str(uuid.uuid4())
    razorpay.lose_next_answer = True

    first = await post_checkout(shop_client, checkout_body({variant_id: 1}), key)
    second = await post_checkout(shop_client, checkout_body({variant_id: 1}), key)

    assert first.status_code == 502
    assert second.status_code == 200
    assert list(razorpay.orders) == [second.json()["razorpay_order_id"]]
    assert await reserved(session_factory, variant_id) == 1


async def test_key_cannot_be_reused_for_another_cart(
    shop_client: AsyncClient, session_factory: SessionFactory
) -> None:
    variant_id = await add_variant(session_factory)
    key = str(uuid.uuid4())
    await post_checkout(shop_client, checkout_body({variant_id: 1}), key)

    response = await post_checkout(shop_client, checkout_body({variant_id: 2}), key)

    assert response.status_code == 409
    assert response.json()["detail"]["code"] == "IDEMPOTENCY_KEY_REUSED"


async def test_problems_the_shopper_can_fix(
    shop_client: AsyncClient, session_factory: SessionFactory
) -> None:
    variant_id = await add_variant(session_factory)
    army_address = {**checkout_body({variant_id: 1})["shipping_address"], "pincode": "900001"}
    cases = [
        ("TOTAL_CHANGED", checkout_body({variant_id: 1}, expected_total_paise=1)),
        ("NOT_ON_SALE", checkout_body({uuid.uuid4(): 1})),
        ("NOT_DELIVERABLE", checkout_body({variant_id: 1}, shipping_address=army_address)),
    ]

    for code, body in cases:
        response = await post_checkout(shop_client, body)
        assert response.status_code == 409, code
        assert response.json()["detail"]["code"] == code
    assert await reserved(session_factory, variant_id) == 0


async def test_invalid_requests_are_rejected(
    shop_client: AsyncClient, session_factory: SessionFactory
) -> None:
    variant_id = await add_variant(session_factory)
    body = checkout_body({variant_id: 1})

    assert (await shop_client.post("/checkout", json=body)).status_code == 422
    for overrides in (
        {"email": "not-an-email"},
        {"phone": "123"},
        {"items": []},
        {"items": body["items"] * 2},
        {"items": [{"variant_id": str(variant_id), "quantity": 11}]},
        {"shipping_address": {**body["shipping_address"], "city": "Pune\x00"}},
    ):
        response = await post_checkout(shop_client, {**body, **overrides})
        assert response.status_code == 422, overrides


async def test_missing_keys_hold_no_stock(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    variant_id = await add_variant(session_factory)
    app.dependency_overrides[get_razorpay_client] = lambda: RazorpayClient(
        razorpay.client().http, None, None
    )

    response = await post_checkout(shop_client, checkout_body({variant_id: 1}))

    assert response.status_code == 503
    assert await reserved(session_factory, variant_id) == 0


async def cancel(client: AsyncClient, key: str) -> Response:
    return await client.post("/checkout/cancel", headers={"Idempotency-Key": key})


async def test_cancelling_a_checkout_frees_its_stock(
    shop_client: AsyncClient, session_factory: SessionFactory
) -> None:
    variant_id = await add_variant(session_factory, stock=1)
    key = str(uuid.uuid4())
    order = (await post_checkout(shop_client, checkout_body({variant_id: 1}), key)).json()

    first = await cancel(shop_client, key)
    second = await cancel(shop_client, key)

    assert first.json() == {"order_id": order["order_id"], "status": "CANCELLED"}
    assert second.json() == first.json()
    assert await reserved(session_factory, variant_id) == 0
    # The last one can be bought again.
    assert (await post_checkout(shop_client, checkout_body({variant_id: 1}))).status_code == 200


async def test_checkout_with_a_payment_on_the_way_is_not_cancelled(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    variant_id = await add_variant(session_factory)
    key = str(uuid.uuid4())
    order = (await post_checkout(shop_client, checkout_body({variant_id: 1}), key)).json()
    payment = razorpay.pay(order["razorpay_order_id"])

    # The webhook has not arrived yet.
    assert (await cancel(shop_client, key)).json()["status"] == "PENDING_PAYMENT"
    await post_webhook(shop_client, "payment.captured", payment)
    assert (await cancel(shop_client, key)).json()["status"] == "PAID"
    assert await reserved(session_factory, variant_id) == 1


async def test_cancelling_when_razorpay_is_down_changes_nothing(
    shop_client: AsyncClient, session_factory: SessionFactory, razorpay: FakeRazorpay
) -> None:
    variant_id = await add_variant(session_factory)
    key = str(uuid.uuid4())
    await post_checkout(shop_client, checkout_body({variant_id: 1}), key)
    razorpay.is_down = True

    assert (await cancel(shop_client, key)).status_code == 502
    assert await reserved(session_factory, variant_id) == 1


async def test_cancelling_an_unknown_checkout(shop_client: AsyncClient) -> None:
    response = await cancel(shop_client, str(uuid.uuid4()))
    assert (response.status_code, response.json()) == (200, None)


async def test_delivery_charge_is_part_of_the_total(
    shop_client: AsyncClient, session_factory: SessionFactory, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr("app.delivery.service.SHIPPING_PAISE", 4900)
    variant_id = await add_variant(session_factory)

    without = await post_checkout(shop_client, checkout_body({variant_id: 1}))
    body = checkout_body({variant_id: 1}, expected_total_paise=PRICE_PAISE + 4900)
    included = await post_checkout(shop_client, body)

    assert without.json()["detail"]["code"] == "TOTAL_CHANGED"
    assert included.json()["amount_paise"] == PRICE_PAISE + 4900
