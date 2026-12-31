"""Tests for accounts: signing up and in, sessions, password reset, and who gets in where."""

import asyncio
import re
import uuid
from datetime import UTC, datetime, timedelta

import httpx2
import jwt
import pytest
from httpx2 import AsyncClient, Response
from pydantic import SecretStr, ValidationError
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.auth import tokens
from app.auth.models import AccountToken, AuthClient, AuthSession
from app.auth.passwords import hash_password
from app.auth.router import COOKIE_NAME
from app.catalog.search_index import SearchClient
from app.core.config import Settings
from app.outbox.handlers import WorkerServices
from app.outbox.models import OutboxEvent
from app.outbox.worker import process_next_event
from app.users.models import User, UserRole
from tests.shop import FakeRazorpay, add_variant, checkout_body, post_checkout

pytestmark = pytest.mark.anyio

SessionMaker = async_sessionmaker[AsyncSession]

EMAIL = "asha@example.com"
PASSWORD = "monsoon-mango-42"
NEW_PASSWORD = "winter-guava-77"


async def register(client: AsyncClient, email: str = EMAIL) -> Response:
    body = {"full_name": "Asha Rao", "email": email, "password": PASSWORD}
    return await client.post("/auth/storefront/register", json=body)


async def log_in(
    client: AsyncClient, password: str = PASSWORD, email: str = EMAIL, app: str = "storefront"
) -> Response:
    return await client.post(f"/auth/{app}/login", json={"email": email, "password": password})


def bearer(response: Response) -> dict[str, str]:
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


async def refresh(client: AsyncClient, cookie: str, app: str = "storefront") -> Response:
    client.cookies.clear()
    return await client.post(f"/auth/{app}/refresh", headers={"Cookie": f"{COOKIE_NAME}={cookie}"})


async def add_staff(session_factory: SessionMaker, role: UserRole = UserRole.ADMIN) -> None:
    async with session_factory() as session:
        password_hash = await hash_password(PASSWORD)
        session.add(User(email=EMAIL, full_name="Ravi", role=role, password_hash=password_hash))
        await session.commit()


class Mailbox:
    def __init__(self) -> None:
        self.sent: list[tuple[str, str, str]] = []

    async def send(self, to: str, subject: str, text: str) -> None:
        self.sent.append((to, subject, text))


async def deliver_emails(session_factory: SessionMaker, razorpay: FakeRazorpay) -> Mailbox:
    """Run the worker until the outbox is empty."""
    mailbox = Mailbox()
    services = WorkerServices(
        mailer=mailbox,
        razorpay=razorpay.client(),
        search=SearchClient(httpx2.AsyncClient(), "http://search", SecretStr("key")),
    )
    while await process_next_event(session_factory, services):
        pass
    return mailbox


def token_in(text: str) -> str:
    match = re.search(r"#token=(\S+)", text)
    assert match is not None
    return match.group(1)


# ---------- Signing up and in ----------


async def test_register_signs_in(shop_client: AsyncClient, session_factory: SessionMaker) -> None:
    response = await register(shop_client, "Asha@Example.com")

    assert response.status_code == 201
    assert response.json()["user"]["email"] == EMAIL
    assert response.json()["user"]["role"] == "CUSTOMER"
    assert response.headers["cache-control"] == "no-store"
    cookie = response.headers["set-cookie"]
    assert "HttpOnly" in cookie
    assert "SameSite=lax" in cookie
    assert "Path=/auth/storefront" in cookie

    account = await shop_client.get("/account", headers=bearer(response))
    assert account.json()["full_name"] == "Asha Rao"

    async with session_factory() as session:
        user = await session.scalar(select(User))
        assert user is not None
        assert user.password_hash is not None
        assert user.password_hash.startswith("$argon2id$")


async def test_nobody_can_choose_their_own_role(shop_client: AsyncClient) -> None:
    body = {"full_name": "Eve", "email": EMAIL, "password": PASSWORD, "role": "ADMIN"}
    response = await shop_client.post("/auth/storefront/register", json=body)
    assert response.json()["user"]["role"] == "CUSTOMER"


async def test_an_email_address_has_one_account(shop_client: AsyncClient) -> None:
    await register(shop_client)
    assert (await register(shop_client, EMAIL.upper())).status_code == 409


@pytest.mark.parametrize(
    "password", ["short", "Password123", "aaaaaaaaaaaa", EMAIL, "x" * 129], ids=str
)
async def test_weak_passwords_are_refused(shop_client: AsyncClient, password: str) -> None:
    body = {"full_name": "Asha", "email": EMAIL, "password": password}
    response = await shop_client.post("/auth/storefront/register", json=body)
    assert response.status_code == 422


async def test_every_failed_sign_in_gets_the_same_answer(
    shop_client: AsyncClient, session_factory: SessionMaker
) -> None:
    await register(shop_client)
    async with session_factory() as session:
        session.add(User(email="nopassword@example.com", full_name="No password"))
        await session.commit()

    answers = [
        await log_in(shop_client, "wrong"),
        await log_in(shop_client, email="nobody@example.com"),
        await log_in(shop_client, email="nopassword@example.com"),
        # The right password, but a customer does not get into the admin portal.
        await log_in(shop_client, app="admin"),
    ]
    assert {answer.status_code for answer in answers} == {401}
    assert len({answer.text for answer in answers}) == 1


async def test_guessing_is_stopped(shop_client: AsyncClient) -> None:
    await register(shop_client)
    for _ in range(10):
        assert (await log_in(shop_client, "wrong")).status_code == 401

    response = await log_in(shop_client)
    assert response.status_code == 429
    assert int(response.headers["retry-after"]) > 0


async def test_other_sites_cannot_use_the_cookie(shop_client: AsyncClient) -> None:
    headers = {"Origin": "https://evil.example"}
    assert (await shop_client.post("/auth/storefront/refresh", headers=headers)).status_code == 403


# ---------- Sessions ----------


async def test_refresh_replaces_the_cookie(shop_client: AsyncClient) -> None:
    first = (await register(shop_client)).cookies[COOKIE_NAME]
    response = await refresh(shop_client, first)

    assert response.status_code == 200
    assert response.cookies[COOKIE_NAME] != first
    assert (await shop_client.get("/account", headers=bearer(response))).status_code == 200


async def test_two_tabs_can_refresh_at_once(shop_client: AsyncClient) -> None:
    cookie = (await register(shop_client)).cookies[COOKIE_NAME]
    responses = await asyncio.gather(*[refresh(shop_client, cookie) for _ in range(4)])

    assert [response.status_code for response in responses] == [200] * 4
    # Only one of them changes the cookie, or the tabs would overwrite each other's.
    assert sum(COOKIE_NAME in response.cookies for response in responses) == 1


async def test_an_old_cookie_ends_the_session(
    shop_client: AsyncClient, session_factory: SessionMaker
) -> None:
    stolen = (await register(shop_client)).cookies[COOKIE_NAME]
    current = await refresh(shop_client, stolen)
    async with session_factory() as session:
        await session.execute(
            update(AuthSession).values(refreshed_at=datetime.now(UTC) - timedelta(minutes=1))
        )
        await session.commit()

    assert (await refresh(shop_client, stolen)).status_code == 401
    assert (await refresh(shop_client, current.cookies[COOKIE_NAME])).status_code == 401
    assert (await shop_client.get("/account", headers=bearer(current))).status_code == 401


@pytest.mark.parametrize("cookie", ["", "x", "x.y", f"{uuid.uuid4()}.secret"])
async def test_made_up_cookies_are_refused(shop_client: AsyncClient, cookie: str) -> None:
    assert (await refresh(shop_client, cookie)).status_code == 401


async def test_an_expired_session_ends(
    shop_client: AsyncClient, session_factory: SessionMaker
) -> None:
    response = await register(shop_client)
    async with session_factory() as session:
        await session.execute(update(AuthSession).values(expires_at=func.now()))
        await session.commit()

    assert (await shop_client.get("/account", headers=bearer(response))).status_code == 401
    assert (await refresh(shop_client, response.cookies[COOKIE_NAME])).status_code == 401


async def test_sign_out_stops_the_access_token_at_once(shop_client: AsyncClient) -> None:
    response = await register(shop_client)
    assert (await shop_client.post("/auth/storefront/logout")).status_code == 204
    assert (await shop_client.get("/account", headers=bearer(response))).status_code == 401


async def test_a_closed_account_is_signed_out_at_once(
    shop_client: AsyncClient, session_factory: SessionMaker
) -> None:
    response = await register(shop_client)
    async with session_factory() as session:
        await session.execute(update(User).values(is_active=False))
        await session.commit()

    assert (await shop_client.get("/account", headers=bearer(response))).status_code == 401
    assert (await log_in(shop_client)).status_code == 401


# ---------- Access tokens ----------


async def test_forged_tokens_are_refused(
    shop_client: AsyncClient, session_factory: SessionMaker
) -> None:
    await register(shop_client)
    async with session_factory() as session:
        session_id = await session.scalar(select(AuthSession.id))
    now = datetime.now(UTC)
    claims = {
        "iss": tokens.ISSUER,
        "aud": "storefront",
        "sid": str(session_id),
        "exp": now + timedelta(minutes=5),
    }
    key = tokens.signing_key
    forged = {
        "wrong key": jwt.encode(claims, "k" * 40, algorithm="HS256"),
        "no signature": jwt.encode(claims, None, algorithm="none"),
        "expired": jwt.encode({**claims, "exp": now - timedelta(1)}, key, algorithm="HS256"),
        "other app": jwt.encode({**claims, "aud": "admin"}, key, algorithm="HS256"),
        "other issuer": jwt.encode({**claims, "iss": "x"}, key, algorithm="HS256"),
        "not a token": "x",
    }
    for name, token in forged.items():
        response = await shop_client.get("/account", headers={"Authorization": f"Bearer {token}"})
        assert response.status_code == 401, name


def test_a_short_signing_secret_is_refused() -> None:
    with pytest.raises(ValidationError, match="at least 32 characters"):
        Settings(auth_jwt_secret=SecretStr("short"))


# ---------- Staff ----------


async def test_staff_sign_in_to_the_admin_portal(
    shop_client: AsyncClient, session_factory: SessionMaker
) -> None:
    await add_staff(session_factory)
    response = await log_in(shop_client, app="admin")
    me = await shop_client.get("/admin/me", headers=bearer(response))
    assert me.json() == {"name": "Ravi", "role": "ADMIN"}


async def test_a_storefront_sign_in_does_not_open_the_admin_portal(
    shop_client: AsyncClient, session_factory: SessionMaker
) -> None:
    await add_staff(session_factory)
    shopper = await log_in(shop_client)
    staff = await log_in(shop_client, app="admin")

    assert (await shop_client.get("/admin/me", headers=bearer(shopper))).status_code == 403
    assert (await shop_client.get("/account", headers=bearer(staff))).status_code == 401
    cookie = shopper.cookies[COOKIE_NAME]
    assert (await refresh(shop_client, cookie, app="admin")).status_code == 401


async def test_losing_the_staff_role_works_at_once(
    shop_client: AsyncClient, session_factory: SessionMaker
) -> None:
    await add_staff(session_factory)
    response = await log_in(shop_client, app="admin")
    async with session_factory() as session:
        await session.execute(update(User).values(role=UserRole.CUSTOMER))
        await session.commit()

    assert (await shop_client.get("/admin/orders", headers=bearer(response))).status_code == 403
    assert (await refresh(shop_client, response.cookies[COOKIE_NAME], "admin")).status_code == 401


async def test_admin_sessions_are_not_extended(
    shop_client: AsyncClient, session_factory: SessionMaker
) -> None:
    await add_staff(session_factory)
    response = await log_in(shop_client, app="admin")
    async with session_factory() as session:
        before = await session.scalar(select(AuthSession.expires_at))
    await refresh(shop_client, response.cookies[COOKIE_NAME], "admin")
    async with session_factory() as session:
        auth_session = await session.scalar(select(AuthSession))
        assert auth_session is not None
        assert auth_session.client == AuthClient.ADMIN
        assert auth_session.expires_at == before


# ---------- Links sent by email ----------


async def test_confirming_the_email_address(
    shop_client: AsyncClient, session_factory: SessionMaker, razorpay: FakeRazorpay
) -> None:
    response = await register(shop_client)
    assert response.json()["user"]["is_email_verified"] is False
    [(to, _, text)] = (await deliver_emails(session_factory, razorpay)).sent
    assert to == EMAIL
    body = {"token": token_in(text)}

    assert (await shop_client.post("/auth/email/verify", json=body)).status_code == 204
    account = await shop_client.get("/account", headers=bearer(response))
    assert account.json()["is_email_verified"] is True
    # Works once.
    assert (await shop_client.post("/auth/email/verify", json=body)).status_code == 404


async def test_password_reset_signs_out_everywhere(
    shop_client: AsyncClient, session_factory: SessionMaker, razorpay: FakeRazorpay
) -> None:
    signed_in = await register(shop_client)
    await deliver_emails(session_factory, razorpay)
    await shop_client.post("/auth/password/forgot", json={"email": EMAIL})
    [(_, _, text)] = (await deliver_emails(session_factory, razorpay)).sent
    token = token_in(text)

    async with session_factory() as session:
        assert (
            await session.scalar(
                select(func.count())
                .select_from(AccountToken)
                .where(AccountToken.token_hash == token)
            )
            == 0
        )
        payloads = await session.scalars(select(OutboxEvent.payload))
        assert all(token not in str(payload) for payload in payloads)

    weak = {"token": token, "new_password": "password123"}
    assert (await shop_client.post("/auth/password/reset", json=weak)).status_code == 422
    # The refused password did not use up the link. Of two parallel requests, one succeeds.
    body = {"token": token, "new_password": NEW_PASSWORD}
    responses = await asyncio.gather(
        *[shop_client.post("/auth/password/reset", json=body) for _ in range(2)]
    )
    assert sorted(response.status_code for response in responses) == [204, 404]

    assert (await shop_client.get("/account", headers=bearer(signed_in))).status_code == 401
    assert (await log_in(shop_client)).status_code == 401
    assert (await log_in(shop_client, NEW_PASSWORD)).status_code == 200
    [(_, subject, _)] = (await deliver_emails(session_factory, razorpay)).sent
    assert subject == "Your password was changed"


async def test_forgot_password_does_not_reveal_accounts(
    shop_client: AsyncClient, session_factory: SessionMaker, razorpay: FakeRazorpay
) -> None:
    await register(shop_client)
    known = await shop_client.post("/auth/password/forgot", json={"email": EMAIL})
    unknown = await shop_client.post("/auth/password/forgot", json={"email": "no@example.com"})
    assert (known.status_code, known.text) == (unknown.status_code, unknown.text)


async def test_a_newer_link_replaces_the_older_one(
    shop_client: AsyncClient, session_factory: SessionMaker, razorpay: FakeRazorpay
) -> None:
    await register(shop_client)
    await deliver_emails(session_factory, razorpay)
    links = []
    for _ in range(2):
        await shop_client.post("/auth/password/forgot", json={"email": EMAIL})
        links.append(token_in((await deliver_emails(session_factory, razorpay)).sent[0][2]))

    old = {"token": links[0], "new_password": NEW_PASSWORD}
    # A link for one purpose does not work for the other.
    mixed = await shop_client.post("/auth/email/verify", json={"token": links[1]})
    assert (await shop_client.post("/auth/password/reset", json=old)).status_code == 404
    assert mixed.status_code == 404


async def test_an_expired_link_is_refused(
    shop_client: AsyncClient, session_factory: SessionMaker, razorpay: FakeRazorpay
) -> None:
    await register(shop_client)
    [(_, _, text)] = (await deliver_emails(session_factory, razorpay)).sent
    async with session_factory() as session:
        await session.execute(update(AccountToken).values(expires_at=func.now()))
        await session.commit()
    body = {"token": token_in(text)}
    assert (await shop_client.post("/auth/email/verify", json=body)).status_code == 404


# ---------- The account ----------


async def test_changing_the_password_signs_out_other_browsers(shop_client: AsyncClient) -> None:
    other = await register(shop_client)
    this = await log_in(shop_client)
    wrong = {"current_password": "wrong", "new_password": NEW_PASSWORD}
    right = {"current_password": PASSWORD, "new_password": NEW_PASSWORD}

    refused = await shop_client.post("/account/password", json=wrong, headers=bearer(this))
    changed = await shop_client.post("/account/password", json=right, headers=bearer(this))

    assert (refused.status_code, changed.status_code) == (409, 204)
    assert (await shop_client.get("/account", headers=bearer(other))).status_code == 401
    assert (await shop_client.get("/account", headers=bearer(this))).status_code == 200


async def test_profile(shop_client: AsyncClient) -> None:
    headers = bearer(await register(shop_client))
    body = {"full_name": "Asha R", "phone": "9876543210"}
    response = await shop_client.put("/account/profile", json=body, headers=headers)
    assert (response.json()["full_name"], response.json()["phone"]) == ("Asha R", "9876543210")

    bad = await shop_client.put(
        "/account/profile", json={"full_name": "Asha", "phone": "123"}, headers=headers
    )
    assert bad.status_code == 422


async def test_account_needs_a_sign_in(shop_client: AsyncClient) -> None:
    for path in ("/account", "/account/orders", "/account/delivery-details"):
        assert (await shop_client.get(path)).status_code == 401


async def test_signed_in_orders_appear_in_the_account(
    shop_client: AsyncClient, session_factory: SessionMaker
) -> None:
    variant_id = await add_variant(session_factory)
    asha = bearer(await register(shop_client))
    ravi = bearer(await register(shop_client, "ravi@example.com"))
    key = {"Idempotency-Key": str(uuid.uuid4())}
    order = await shop_client.post(
        "/checkout", json=checkout_body({variant_id: 2}), headers={**asha, **key}
    )
    assert order.status_code == 200, order.text
    # A guest's order belongs to no account.
    await post_checkout(shop_client, checkout_body({variant_id: 1}))

    mine = (await shop_client.get("/account/orders", headers=asha)).json()
    assert mine["total"] == 1
    assert mine["items"][0]["id"] == order.json()["order_id"]
    assert mine["items"][0]["items"][0]["quantity"] == 2
    assert (await shop_client.get("/account/orders", headers=ravi)).json()["total"] == 0


async def test_checkout_refuses_an_ended_sign_in(
    shop_client: AsyncClient, session_factory: SessionMaker
) -> None:
    variant_id = await add_variant(session_factory)
    headers = {"Authorization": "Bearer old", "Idempotency-Key": str(uuid.uuid4())}
    response = await shop_client.post(
        "/checkout", json=checkout_body({variant_id: 1}), headers=headers
    )
    assert response.status_code == 401


async def test_cancelled_checkouts_are_not_listed_but_fill_in_the_next_one(
    shop_client: AsyncClient, session_factory: SessionMaker
) -> None:
    variant_id = await add_variant(session_factory)
    asha = bearer(await register(shop_client))
    assert (await shop_client.get("/account/delivery-details", headers=asha)).json() is None

    key = {"Idempotency-Key": str(uuid.uuid4())}
    body = checkout_body({variant_id: 1})
    await shop_client.post("/checkout", json=body, headers={**asha, **key})
    await shop_client.post("/checkout/cancel", headers=key)

    assert (await shop_client.get("/account/orders", headers=asha)).json()["total"] == 0
    details = (await shop_client.get("/account/delivery-details", headers=asha)).json()
    assert details["phone"] == body["phone"]
    assert details["shipping_address"]["pincode"] == "411001"
