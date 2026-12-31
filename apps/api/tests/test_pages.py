"""Tests for the sections of the home page: draft, preview, publish and history."""

import asyncio
import uuid
from datetime import timedelta
from typing import Any

import pytest
from httpx2 import AsyncClient, Response
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.auth.dependencies import require_staff
from app.auth.schemas import StaffUser
from app.main import app
from app.pages import preview
from app.pages.models import PageKey, PageVersion
from app.users.models import UserRole
from tests.shop import add_variant

pytestmark = pytest.mark.anyio

SHOP_PAGE = "/pages/home"
ADMIN_PAGE = "/admin/pages/home"

HERO = {"id": str(uuid.uuid4()), "is_visible": True, "type": "hero"}


def product_row(**overrides: Any) -> dict[str, Any]:
    row = {
        "id": str(uuid.uuid4()),
        "is_visible": True,
        "type": "product_row",
        "title": "New in",
        "source": "newest",
        "category_slug": None,
        "product_slugs": [],
    }
    return row | overrides


@pytest.fixture
def client(shop_client: AsyncClient) -> AsyncClient:
    """A client signed in as an admin. The shop's own endpoints ignore that."""
    sign_in(UserRole.ADMIN)
    return shop_client


def sign_in(role: UserRole) -> None:
    app.dependency_overrides[require_staff] = lambda: StaffUser(name="Asha", role=role)


async def save(client: AsyncClient, revision: int, sections: list[dict[str, Any]]) -> Response:
    body = {"revision": revision, "sections": sections}
    return await client.put(f"{ADMIN_PAGE}/draft", json=body)


async def publish(client: AsyncClient, revision: int) -> Response:
    return await client.post(f"{ADMIN_PAGE}/publish", json={"revision": revision})


async def shop_types(client: AsyncClient) -> list[str]:
    response = await client.get(SHOP_PAGE)
    return [section["type"] for section in response.json()["sections"]]


async def test_the_shop_starts_with_the_original_page(client: AsyncClient) -> None:
    assert await shop_types(client) == [
        "hero",
        "category_tiles",
        "product_row",
        "promo_band",
        "department_tabs",
        "recently_viewed",
        "budget_links",
    ]
    page = (await client.get(ADMIN_PAGE)).json()
    assert page["revision"] == 0
    assert page["has_unpublished_changes"] is False
    assert page["versions"] == []


async def test_a_draft_is_only_shown_after_publishing(client: AsyncClient) -> None:
    before = await shop_types(client)
    row = product_row()

    saved = (await save(client, 0, [row, HERO])).json()
    assert saved["revision"] == 1
    assert saved["has_unpublished_changes"] is True
    assert saved["updated_by"] == "Asha"
    assert await shop_types(client) == before

    published = (await publish(client, 1)).json()
    assert published["has_unpublished_changes"] is False
    assert (await client.get(SHOP_PAGE)).json()["sections"] == [row, HERO]
    # The page the shop started with is kept, so that it can come back.
    assert [(version["number"], version["published_by"]) for version in published["versions"]] == [
        (2, "Asha"),
        (1, "eShop"),
    ]

    restored = await save(client, 1, published["versions"][1]["sections"])
    await publish(client, restored.json()["revision"])
    assert await shop_types(client) == before


async def test_hidden_sections_stay_in_the_draft_only(client: AsyncClient) -> None:
    hidden = product_row(is_visible=False)
    saved = (await save(client, 0, [HERO, hidden])).json()
    assert saved["sections"] == [HERO, hidden]
    await publish(client, 1)
    assert await shop_types(client) == ["hero"]


async def test_nobody_overwrites_a_colleague(client: AsyncClient) -> None:
    await save(client, 0, [HERO])
    assert (await save(client, 0, [product_row()])).status_code == 409
    assert (await publish(client, 0)).status_code == 409
    assert (await client.get(ADMIN_PAGE)).json()["sections"] == [HERO]


async def test_parallel_saves_and_publishes(client: AsyncClient) -> None:
    saves = await asyncio.gather(*[save(client, 0, [HERO]) for _ in range(5)])
    assert sorted(response.status_code for response in saves) == [200, 409, 409, 409, 409]
    publishes = await asyncio.gather(*[publish(client, 1) for _ in range(5)])
    assert sorted(response.status_code for response in publishes) == [200, 409, 409, 409, 409]


async def test_publish_refuses_an_empty_page_and_no_changes(client: AsyncClient) -> None:
    await save(client, 0, [HERO | {"is_visible": False}])
    empty = await publish(client, 1)
    assert empty.status_code == 409
    assert "at least one section" in empty.json()["detail"]

    await save(client, 1, [HERO])
    assert (await publish(client, 2)).status_code == 200
    assert (await publish(client, 2)).json()["detail"] == "There are no changes to publish"


@pytest.mark.parametrize(
    "sections",
    [
        [HERO, HERO],
        [HERO, HERO | {"id": str(uuid.uuid4())}],
        [product_row(title="  ")],
        [product_row(source="category")],
        [product_row(source="picked")],
        [product_row(source="picked", product_slugs=["shirt", "shirt"])],
        [product_row(product_slugs=["../admin"])],
        [HERO | {"type": "html"}],
        [product_row() for _ in range(31)],
    ],
)
async def test_invalid_pages_are_refused(
    client: AsyncClient, sections: list[dict[str, Any]]
) -> None:
    assert (await save(client, 0, sections)).status_code == 422


async def test_staff_can_look_but_not_change(client: AsyncClient) -> None:
    sign_in(UserRole.STAFF)
    assert (await client.get(ADMIN_PAGE)).status_code == 200
    assert (await client.post(f"{ADMIN_PAGE}/preview-link")).status_code == 200
    assert (await save(client, 0, [HERO])).status_code == 403
    assert (await publish(client, 0)).status_code == 403

    app.dependency_overrides.pop(require_staff)
    assert (await client.get(ADMIN_PAGE)).status_code == 401
    assert (await client.post(f"{ADMIN_PAGE}/preview-link")).status_code == 401


async def test_the_preview_shows_the_draft(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def open_preview() -> Response:
        link = (await client.post(f"{ADMIN_PAGE}/preview-link")).json()["url"]
        address, token = link.split("?token=")
        assert address == "http://localhost:3000/preview/home"
        return await client.get(f"{SHOP_PAGE}/preview", params={"token": token})

    assert len((await open_preview()).json()["sections"]) == 7
    await save(client, 0, [HERO, product_row(is_visible=False)])
    assert (await open_preview()).json() == {"sections": [HERO]}

    wrong = await client.get(f"{SHOP_PAGE}/preview", params={"token": "wrong"})
    assert wrong.status_code == 404
    monkeypatch.setattr(preview, "PREVIEW_LIFETIME", timedelta(seconds=-1))
    assert (await open_preview()).status_code == 404


async def test_a_preview_link_does_not_sign_anybody_in(client: AsyncClient) -> None:
    link = (await client.post(f"{ADMIN_PAGE}/preview-link")).json()["url"]
    app.dependency_overrides.pop(require_staff)
    headers = {"Authorization": f"Bearer {link.split('?token=')[1]}"}
    assert (await client.get(ADMIN_PAGE, headers=headers)).status_code == 401


async def test_names_the_products_in_the_draft(
    client: AsyncClient, session_factory: async_sessionmaker[AsyncSession]
) -> None:
    await add_variant(session_factory)
    products = (await client.get("/admin/products")).json()["items"]
    slug = products[0]["slug"]

    row = product_row(source="picked", product_slugs=[slug, "gone"])
    page = (await save(client, 0, [row])).json()
    assert page["products"] == [
        {"slug": slug, "name": "Shirt", "image_url": None, "is_on_sale": True}
    ]


async def test_a_section_the_code_no_longer_knows_is_left_out(
    client: AsyncClient, session_factory: async_sessionmaker[AsyncSession]
) -> None:
    async with session_factory() as session:
        old = {"id": str(uuid.uuid4()), "is_visible": True, "type": "removed"}
        session.add(
            PageVersion(page=PageKey.HOME, number=1, sections=[old, HERO], published_by="Asha")
        )
        await session.commit()
    assert await shop_types(client) == ["hero"]
