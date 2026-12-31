from collections.abc import AsyncIterator

import pytest
from httpx2 import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.catalog.models import Category, InventoryItem, Product, ProductStatus, ProductVariant
from app.core.database import get_session
from app.main import app
from scripts.sample_catalog import PRODUCTS
from scripts.seed import seed_catalog

pytestmark = pytest.mark.anyio

ACTIVE_COUNT = sum(1 for product in PRODUCTS if product.status == ProductStatus.ACTIVE)


@pytest.fixture
async def client(session: AsyncSession) -> AsyncIterator[AsyncClient]:
    """A client for the API, with the sample catalogue loaded."""
    await seed_catalog(session)
    app.dependency_overrides[get_session] = lambda: session
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client
    app.dependency_overrides.clear()


async def get_list(client: AsyncClient, params: list[tuple[str, str]]) -> dict:
    response = await client.get("/catalog/products", params=params)
    assert response.status_code == 200, response.text
    return response.json()


def slugs(body: dict) -> set[str]:
    return {item["slug"] for item in body["items"]}


def option_counts(body: dict, name: str) -> dict[str, int]:
    for facet in body["facets"]["options"]:
        if facet["name"] == name:
            return {value["value"]: value["count"] for value in facet["values"]}
    return {}


async def test_pages_cover_every_active_product_once(client: AsyncClient) -> None:
    first = await get_list(client, [("page_size", "12")])
    second = await get_list(client, [("page_size", "12"), ("page", "2")])

    assert first["total"] == ACTIVE_COUNT
    assert len(slugs(first)) + len(slugs(second)) == ACTIVE_COUNT
    assert slugs(first).isdisjoint(slugs(second))


@pytest.mark.parametrize(
    "params",
    [
        [("page_size", "12"), ("page", "2")],
        [("on_sale", "true"), ("sort", "price_asc")],
        [("category", "clothing"), ("option", "Colour:Navy")],
        [("q", "no such product")],
    ],
)
async def test_product_cards_match_the_product_list(
    client: AsyncClient, params: list[tuple[str, str]]
) -> None:
    response = await client.get("/catalog/product-cards", params=params)
    assert response.status_code == 200
    assert response.json() == (await get_list(client, params))["items"]


async def test_drafts_are_hidden(client: AsyncClient) -> None:
    body = await get_list(client, [("q", "charging pad")])
    detail = await client.get("/catalog/products/magnetic-wireless-charging-pad")

    assert body["total"] == 0
    assert body["facets"]["price"] is None
    assert detail.status_code == 404


async def test_category_includes_subcategories(client: AsyncClient) -> None:
    body = await get_list(client, [("category", "clothing")])

    assert {item["category_slug"] for item in body["items"]} == {
        "mens-clothing",
        "womens-clothing",
    }
    counts = {facet["slug"]: facet["count"] for facet in body["facets"]["categories"]}
    assert counts["clothing"] == counts["mens-clothing"] + counts["womens-clothing"]
    # The category facet ignores its own filter, so other departments stay available.
    assert counts["footwear"] > 0


async def test_facet_keeps_its_other_values_after_a_pick(client: AsyncClient) -> None:
    everything = await get_list(client, [("category", "clothing")])
    picked = await get_list(client, [("category", "clothing"), ("option", "Colour:Navy")])

    assert slugs(picked) == {"stretch-cotton-chinos"}
    assert picked["items"][0]["colours"] == ["Navy", "Khaki"]
    assert option_counts(picked, "Colour") == option_counts(everything, "Colour")
    brands = {brand["value"]: brand["count"] for brand in picked["facets"]["brands"]}
    assert [brand for brand, count in brands.items() if count > 0] == ["Ruhaan & Co"]


@pytest.mark.parametrize(
    "picked_filters",
    [
        [("option", "Colour:Navy")],
        [("option", "Colour:Navy"), ("option", "Size:S"), ("on_sale", "true")],
        [("brand", "Ruhaan & Co"), ("max_price_paise", "1")],
    ],
)
async def test_picking_a_filter_never_removes_another(
    client: AsyncClient, picked_filters: list[tuple[str, str]]
) -> None:
    before = (await get_list(client, [("category", "clothing")]))["facets"]
    after = (await get_list(client, [("category", "clothing"), *picked_filters]))["facets"]

    def offered(facets: dict) -> dict:
        return {
            "categories": [category["slug"] for category in facets["categories"]],
            "brands": [brand["value"] for brand in facets["brands"]],
            "options": {
                option["name"]: [value["value"] for value in option["values"]]
                for option in facets["options"]
            },
            "price": facets["price"],
        }

    assert offered(after) == offered(before)


async def test_category_counts_ignore_brands_and_options(client: AsyncClient) -> None:
    """The shop clears them when a shopper picks another category."""
    before = await get_list(client, [("category", "clothing")])
    after = await get_list(client, [("category", "clothing"), ("option", "Colour:Navy")])

    assert after["facets"]["categories"] == before["facets"]["categories"]


async def test_all_filters_must_match_the_same_variant(client: AsyncClient) -> None:
    # The shirt is in stock in Sky Blue only as M. Size L exists but is sold out.
    filters = [("q", "linen"), ("option", "Colour:Sky Blue"), ("option", "Size:L")]

    assert (await get_list(client, filters))["total"] == 1
    assert (await get_list(client, [*filters, ("in_stock", "true")]))["total"] == 0


async def test_price_filter_sets_the_card_price(client: AsyncClient) -> None:
    body = await get_list(client, [("q", "percale"), ("min_price_paise", "240000")])

    assert body["items"][0]["price_paise"] == 249900
    assert body["items"][0]["has_price_range"] is False
    assert body["facets"]["price"] == {"min_paise": 199900, "max_paise": 249900}


async def test_on_sale_filter_and_count(client: AsyncClient) -> None:
    everything = await get_list(client, [("page_size", "48")])
    on_sale = await get_list(client, [("on_sale", "true"), ("page_size", "48")])

    assert 0 < on_sale["total"] < everything["total"]
    assert everything["facets"]["on_sale_count"] == on_sale["total"]
    assert all(item["compare_at_price_paise"] is not None for item in on_sale["items"])


async def test_slug_filter_finds_saved_products(client: AsyncClient) -> None:
    body = await get_list(
        client,
        [("slug", "cast-iron-dosa-tawa"), ("slug", "relaxed-rayon-top"), ("slug", "gone")],
    )

    assert slugs(body) == {"cast-iron-dosa-tawa", "relaxed-rayon-top"}


async def test_sizes_sort_in_wearing_order(client: AsyncClient) -> None:
    body = await get_list(client, [("category", "clothing")])

    assert list(option_counts(body, "Size")) == ["S", "M", "L", "XL"]
    assert body["facets"]["options"][0]["name"] == "Colour"


async def test_price_sort(client: AsyncClient) -> None:
    ascending = await get_list(client, [("sort", "price_asc"), ("page_size", "48")])
    prices = [item["price_paise"] for item in ascending["items"]]

    assert prices == sorted(prices)


async def test_search_treats_wildcards_as_text(client: AsyncClient) -> None:
    assert (await get_list(client, [("q", "%")]))["total"] < ACTIVE_COUNT
    assert (await get_list(client, [("q", "_")]))["total"] == 0


@pytest.mark.parametrize(
    "param", [("option", "Navy"), ("q", "a\x00b"), ("page", "0"), ("min_price_paise", "9" * 30)]
)
async def test_bad_filters_are_rejected(client: AsyncClient, param: tuple[str, str]) -> None:
    response = await client.get("/catalog/products", params=[param])

    assert response.status_code == 422


async def test_detail_reports_capped_available_stock(
    client: AsyncClient, session: AsyncSession
) -> None:
    stock = await session.scalar(
        select(InventoryItem)
        .join(InventoryItem.variant)
        .where(ProductVariant.sku == "RUH-CHI-NVY-34")
    )
    stock.quantity_reserved = 1
    await session.flush()

    response = await client.get("/catalog/products/stretch-cotton-chinos")

    quantities = {
        variant["sku"]: variant["available_quantity"] for variant in response.json()["variants"]
    }
    assert quantities["RUH-CHI-NVY-34"] == 2
    assert quantities["RUH-CHI-KHA-32"] == 10


async def test_cart_variants_leave_out_what_is_not_on_sale(
    client: AsyncClient, session: AsyncSession
) -> None:
    on_sale = await session.scalar(select(ProductVariant).where(ProductVariant.sku == "KIR-TAW-30"))
    draft = await session.scalar(select(ProductVariant).where(ProductVariant.sku == "VOL-PAD-15"))

    response = await client.get(
        "/catalog/variants", params=[("id", str(on_sale.id)), ("id", str(draft.id))]
    )

    assert [variant["sku"] for variant in response.json()] == ["KIR-TAW-30"]
    assert response.json()[0]["product_slug"] == "cast-iron-dosa-tawa"


async def test_variant_without_a_stock_row_is_sold_out(
    client: AsyncClient, session: AsyncSession
) -> None:
    category = await session.scalar(select(Category).where(Category.slug == "audio"))
    product = Product(
        category_id=category.id,
        name="Test Radio",
        slug="test-radio",
        brand="Voltera",
        status=ProductStatus.ACTIVE,
        variants=[ProductVariant(sku="TEST-RADIO", name="Test Radio", price_paise=100)],
    )
    session.add(product)
    await session.flush()

    body = await get_list(client, [("q", "Test Radio")])

    assert body["items"][0]["in_stock"] is False


async def test_categories_list_parents(client: AsyncClient) -> None:
    body = (await client.get("/catalog/categories")).json()
    parents = {category["slug"]: category["parent_slug"] for category in body}

    assert parents["clothing"] is None
    assert parents["mens-clothing"] == "clothing"
