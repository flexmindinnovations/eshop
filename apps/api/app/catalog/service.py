"""Read-only catalogue queries for the storefront.

Search and facets run in PostgreSQL for now. The response shape does not depend on that, so
Meilisearch can take over later without changing the storefront.
"""

import re
import uuid
from collections import defaultdict
from collections.abc import Iterable

from sqlalchemy import ColumnElement, Subquery, func, or_, select, true
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.catalog.models import (
    Category,
    InventoryItem,
    Product,
    ProductMedia,
    ProductStatus,
    ProductVariant,
)
from app.catalog.schemas import (
    MAX_QUANTITY_PER_LINE,
    CartVariant,
    CategoryFacet,
    CategorySummary,
    FacetValue,
    OptionFacet,
    PriceRange,
    ProductCard,
    ProductDetail,
    ProductFacets,
    ProductListQuery,
    ProductListResponse,
    ProductMediaItem,
    ProductSort,
    VariantDetail,
)
from app.core.storage import storage

COLOUR_OPTION = "Colour"

# Named sizes in the order shoppers expect. Other values sort by number, then by letter.
NAMED_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Single", "Double", "Queen", "King"]

AVAILABLE_STOCK = InventoryItem.quantity_on_hand - InventoryItem.quantity_reserved


def option_value_order(value: str) -> tuple[int, float, str]:
    """Sort key that gives S, M, L and 7, 8, 10 instead of alphabetical order."""
    if value in NAMED_SIZES:
        return (0, NAMED_SIZES.index(value), value)
    leading_number = re.match(r"\d+(\.\d+)?", value)
    if leading_number is not None:
        return (1, float(leading_number.group()), value)
    return (2, 0, value)


def option_name_order(name: str) -> tuple[bool, str]:
    """Sort key that puts Colour first, because shoppers choose it first."""
    return (name != COLOUR_OPTION, name)


def variant_order(variant: ProductVariant) -> list[tuple[int, float, str]]:
    names = sorted(variant.options, key=option_name_order)
    return [option_value_order(variant.options[name]) for name in names]


def available_quantity(variant: ProductVariant) -> int:
    # The relationship is None when a variant has no stock row, which means no stock.
    stock = variant.inventory_item
    if stock is None:
        return 0
    return min(stock.quantity_on_hand - stock.quantity_reserved, MAX_QUANTITY_PER_LINE)


def build_media_items(media: list[ProductMedia]) -> list[ProductMediaItem]:
    items = []
    for item in media:
        thumbnail_url = None
        if item.thumbnail_key is not None:
            thumbnail_url = storage.public_url(item.thumbnail_key)
        items.append(
            ProductMediaItem(
                id=item.id,
                kind=item.kind,
                alt_text=item.alt_text,
                url=storage.public_url(item.file_key),
                thumbnail_url=thumbnail_url,
            )
        )
    return items


def main_image_url(media: list[ProductMedia]) -> str | None:
    """The small picture that stands for the product in lists."""
    for item in media:
        if item.thumbnail_key is not None:
            return storage.public_url(item.thumbnail_key)
    return None


def group_option_filters(option_filters: list[str]) -> dict[str, list[str]]:
    """Turn ["Colour:Navy", "Colour:Khaki"] into {"Colour": ["Navy", "Khaki"]}."""
    values_by_name: dict[str, list[str]] = defaultdict(list)
    for option_filter in option_filters:
        name, value = option_filter.split(":", maxsplit=1)
        values_by_name[name].append(value)
    return dict(values_by_name)


def visible_to_shoppers() -> list[ColumnElement[bool]]:
    return [
        Product.status == ProductStatus.ACTIVE,
        ProductVariant.is_active.is_(True),
        Category.is_active.is_(True),
    ]


def matching_variants(query: ProductListQuery, *, ignore: str | None = None) -> Subquery:
    """Every visible variant that matches the filters.

    `ignore` leaves out one filter: "category", "brand", "price", "in_stock", "on_sale"
    or an option as "option:<name>". A facet ignores its own filter, so that after picking one
    brand the shopper still sees the others.
    """
    conditions = visible_to_shoppers()

    if query.q is not None:
        for word in query.q.split():
            conditions.append(
                or_(
                    Product.name.icontains(word, autoescape=True),
                    Product.brand.icontains(word, autoescape=True),
                    Product.description.icontains(word, autoescape=True),
                    Category.name.icontains(word, autoescape=True),
                )
            )

    if query.category is not None and ignore != "category":
        # The category itself, then its children, their children, and so on.
        tree = select(Category.id).where(Category.slug == query.category).cte(recursive=True)
        # UNION, not UNION ALL, so a loop in the data cannot make the query run forever.
        tree = tree.union(select(Category.id).where(Category.parent_id == tree.c.id))
        conditions.append(Product.category_id.in_(select(tree.c.id)))

    if query.brand and ignore != "brand":
        conditions.append(Product.brand.in_(query.brand))

    for name, values in group_option_filters(query.option).items():
        if ignore != f"option:{name}":
            conditions.append(ProductVariant.options[name].astext.in_(values))

    if ignore != "price":
        if query.min_price_paise is not None:
            conditions.append(ProductVariant.price_paise >= query.min_price_paise)
        if query.max_price_paise is not None:
            conditions.append(ProductVariant.price_paise <= query.max_price_paise)

    if query.in_stock and ignore != "in_stock":
        conditions.append(AVAILABLE_STOCK > 0)

    if query.on_sale and ignore != "on_sale":
        conditions.append(ProductVariant.compare_at_price_paise.is_not(None))

    if query.slug:
        conditions.append(Product.slug.in_(query.slug))

    return (
        select(
            ProductVariant.id.label("variant_id"),
            ProductVariant.product_id,
            ProductVariant.options,
            ProductVariant.price_paise,
            ProductVariant.compare_at_price_paise,
            Product.brand,
            Product.category_id,
            func.coalesce(AVAILABLE_STOCK, 0).label("available"),
        )
        .join(Product, Product.id == ProductVariant.product_id)
        .join(Category, Category.id == Product.category_id)
        .outerjoin(InventoryItem, InventoryItem.variant_id == ProductVariant.id)
        .where(*conditions)
        .subquery()
    )


def variants_in_scope(query: ProductListQuery) -> Subquery:
    """What the shopper is looking through: the search and the category, without other filters.

    It decides which filters are offered. So picking one changes the counts, but never makes
    another one disappear.
    """
    return matching_variants(ProductListQuery(q=query.q, category=query.category, slug=query.slug))


async def list_categories(session: AsyncSession) -> list[CategorySummary]:
    categories = list(
        await session.scalars(
            select(Category)
            .where(Category.is_active.is_(True))
            .order_by(Category.sort_order, Category.name)
        )
    )
    slugs_by_id = {category.id: category.slug for category in categories}

    summaries = []
    for category in categories:
        summaries.append(
            CategorySummary(
                slug=category.slug,
                name=category.name,
                description=category.description,
                parent_slug=slugs_by_id.get(category.parent_id),
            )
        )
    return summaries


async def load_category_facet(
    session: AsyncSession, query: ProductListQuery
) -> list[CategoryFacet]:
    # The shop clears the brands and options when a shopper picks another category, because they
    # rarely carry over. So they do not count here either.
    kept_filters = query.model_copy(update={"brand": [], "option": []})
    matches = matching_variants(kept_filters, ignore="category")
    # Every category of the search is listed, also when the price or stock leaves it empty.
    scope = matching_variants(ProductListQuery(q=query.q, slug=query.slug))
    rows = await session.execute(
        select(Category.slug, func.count(matches.c.product_id.distinct()))
        .join(scope, scope.c.category_id == Category.id)
        .outerjoin(matches, matches.c.variant_id == scope.c.variant_id)
        .group_by(Category.slug)
    )
    own_counts = {slug: count for slug, count in rows}

    categories = await list_categories(session)
    parents = {category.slug: category.parent_slug for category in categories}

    # Add each category's products to all of its ancestors.
    total_counts: dict[str, int] = defaultdict(int)
    for slug, count in own_counts.items():
        visited: set[str] = set()
        current: str | None = slug
        while current is not None and current not in visited:
            visited.add(current)
            total_counts[current] += count
            current = parents.get(current)

    return [
        CategoryFacet(
            slug=category.slug,
            name=category.name,
            parent_slug=category.parent_slug,
            count=total_counts.get(category.slug, 0),
        )
        for category in categories
        if category.slug in total_counts or category.slug == query.category
    ]


def with_empty_values(counts: dict[str, int], values: Iterable[str]) -> dict[str, int]:
    """Add the values that match nothing at the moment, with a count of 0."""
    result = dict(counts)
    for value in values:
        result.setdefault(value, 0)
    return result


async def load_brand_facet(session: AsyncSession, query: ProductListQuery) -> list[FacetValue]:
    matches = matching_variants(query, ignore="brand")
    rows = await session.execute(
        select(matches.c.brand, func.count(matches.c.product_id.distinct())).group_by(
            matches.c.brand
        )
    )
    scope = variants_in_scope(query)
    offered = await session.scalars(select(scope.c.brand).distinct())
    # Picked values always stay, so the shopper can clear them.
    counts = with_empty_values({brand: count for brand, count in rows}, [*offered, *query.brand])
    return [FacetValue(value=brand, count=counts[brand]) for brand in sorted(counts)]


async def load_option_facets(session: AsyncSession, query: ProductListQuery) -> list[OptionFacet]:
    selected_options = group_option_filters(query.option)

    # Offer only the options found in this search and category: no "Waist" among the cookware.
    scope = variants_in_scope(query)
    option = func.jsonb_each_text(scope.c.options).table_valued("key", "value")
    offered: dict[str, set[str]] = defaultdict(set)
    for name, value in await session.execute(
        select(option.c.key, option.c.value).select_from(scope).join(option, true()).distinct()
    ):
        offered[name].add(value)
    names = sorted(set(offered) | set(selected_options), key=option_name_order)

    facets = []
    for name in names:
        selected_values = selected_options.get(name, [])
        matches = matching_variants(query, ignore=f"option:{name}")
        value_column = matches.c.options[name].astext.label("value")
        rows = await session.execute(
            select(value_column, func.count(matches.c.product_id.distinct()))
            .where(matches.c.options.has_key(name))
            .group_by(value_column)
        )
        counts = with_empty_values(
            {value: count for value, count in rows},
            [*offered.get(name, set()), *selected_values],
        )

        # A filter with a single value does not narrow anything.
        if len(counts) < 2 and not selected_values:
            continue

        values = [
            FacetValue(value=value, count=counts[value])
            for value in sorted(counts, key=option_value_order)
        ]
        facets.append(OptionFacet(name=name, values=values))
    return facets


async def load_price_range(session: AsyncSession, query: ProductListQuery) -> PriceRange | None:
    # The ends of the price slider stay put while the shopper picks other filters.
    scope = variants_in_scope(query)
    row = (
        await session.execute(select(func.min(scope.c.price_paise), func.max(scope.c.price_paise)))
    ).one()
    if row[0] is None:
        return None
    return PriceRange(min_paise=row[0], max_paise=row[1])


async def count_in_stock(session: AsyncSession, query: ProductListQuery) -> int:
    matches = matching_variants(query, ignore="in_stock")
    count = await session.scalar(
        select(func.count(matches.c.product_id.distinct())).where(matches.c.available > 0)
    )
    return count or 0


async def count_on_sale(session: AsyncSession, query: ProductListQuery) -> int:
    matches = matching_variants(query, ignore="on_sale")
    count = await session.scalar(
        select(func.count(matches.c.product_id.distinct())).where(
            matches.c.compare_at_price_paise.is_not(None)
        )
    )
    return count or 0


def build_product_card(product: Product, matching_ids: set[uuid.UUID]) -> ProductCard:
    active_variants = sorted(
        (variant for variant in product.variants if variant.is_active), key=variant_order
    )
    matching = [variant for variant in active_variants if variant.id in matching_ids]
    cheapest = min(matching, key=lambda variant: variant.price_paise)
    highest_price = max(variant.price_paise for variant in matching)

    # Colours that match the filters come first, so a card filtered by Navy shows navy.
    others = [variant for variant in active_variants if variant.id not in matching_ids]
    colours: list[str] = []
    for variant in matching + others:
        colour = variant.options.get(COLOUR_OPTION)
        if colour is not None and colour not in colours:
            colours.append(colour)

    return ProductCard(
        slug=product.slug,
        name=product.name,
        brand=product.brand,
        category_slug=product.category.slug,
        price_paise=cheapest.price_paise,
        compare_at_price_paise=cheapest.compare_at_price_paise,
        has_price_range=highest_price > cheapest.price_paise,
        in_stock=any(available_quantity(variant) > 0 for variant in matching),
        colours=colours,
        image_url=main_image_url(product.media),
    )


async def list_product_cards(session: AsyncSession, query: ProductListQuery) -> list[ProductCard]:
    """One page of products, without the total and the filters."""
    matches = matching_variants(query)
    lowest_price = func.min(matches.c.price_paise)

    # Every order ends with the unique id, so no product repeats or goes missing between pages.
    if query.sort == ProductSort.PRICE_ASC:
        order_by = [lowest_price.asc(), Product.name, Product.id]
    elif query.sort == ProductSort.PRICE_DESC:
        order_by = [lowest_price.desc(), Product.name, Product.id]
    elif query.sort == ProductSort.NAME:
        order_by = [Product.name, Product.id]
    else:
        order_by = [Product.created_at.desc(), Product.name, Product.id]

    page_rows = (
        await session.execute(
            select(Product.id, func.array_agg(matches.c.variant_id))
            .join(matches, matches.c.product_id == Product.id)
            .group_by(Product.id)
            .order_by(*order_by)
            .limit(query.page_size)
            .offset((query.page - 1) * query.page_size)
        )
    ).all()

    products = await session.scalars(
        select(Product)
        .where(Product.id.in_([row[0] for row in page_rows]))
        .options(
            selectinload(Product.category),
            selectinload(Product.variants).selectinload(ProductVariant.inventory_item),
            selectinload(Product.media),
        )
    )
    products_by_id = {product.id: product for product in products}

    return [
        build_product_card(products_by_id[product_id], set(variant_ids))
        for product_id, variant_ids in page_rows
    ]


async def list_products(session: AsyncSession, query: ProductListQuery) -> ProductListResponse:
    matches = matching_variants(query)
    total = await session.scalar(select(func.count(matches.c.product_id.distinct())))

    return ProductListResponse(
        items=await list_product_cards(session, query),
        total=total or 0,
        page=query.page,
        page_size=query.page_size,
        facets=ProductFacets(
            categories=await load_category_facet(session, query),
            brands=await load_brand_facet(session, query),
            options=await load_option_facets(session, query),
            price=await load_price_range(session, query),
            in_stock_count=await count_in_stock(session, query),
            on_sale_count=await count_on_sale(session, query),
        ),
    )


async def find_product(session: AsyncSession, slug: str) -> ProductDetail | None:
    """The product with this slug, or None when it does not exist or is not on sale."""
    product = await session.scalar(
        select(Product)
        .join(Product.category)
        .where(
            Product.slug == slug,
            Product.status == ProductStatus.ACTIVE,
            Category.is_active.is_(True),
        )
        .options(
            selectinload(Product.category),
            selectinload(Product.variants).selectinload(ProductVariant.inventory_item),
            selectinload(Product.media),
        )
    )
    if product is None:
        return None

    variants = sorted(
        (variant for variant in product.variants if variant.is_active), key=variant_order
    )
    if not variants:
        return None

    return ProductDetail(
        slug=product.slug,
        name=product.name,
        brand=product.brand,
        description=product.description,
        category_slug=product.category.slug,
        category_name=product.category.name,
        media=build_media_items(product.media),
        variants=[
            VariantDetail(
                id=variant.id,
                sku=variant.sku,
                options=variant.options,
                price_paise=variant.price_paise,
                compare_at_price_paise=variant.compare_at_price_paise,
                available_quantity=available_quantity(variant),
            )
            for variant in variants
        ],
    )


async def find_cart_variants(
    session: AsyncSession, variant_ids: list[uuid.UUID]
) -> list[CartVariant]:
    """Current details of these variants. Ones that are no longer on sale are left out."""
    variants = await session.scalars(
        select(ProductVariant)
        .join(ProductVariant.product)
        .join(Product.category)
        .where(ProductVariant.id.in_(variant_ids), *visible_to_shoppers())
        .options(
            selectinload(ProductVariant.inventory_item),
            selectinload(ProductVariant.product).selectinload(Product.category),
            selectinload(ProductVariant.product).selectinload(Product.media),
        )
    )
    return [
        CartVariant(
            id=variant.id,
            sku=variant.sku,
            options=variant.options,
            price_paise=variant.price_paise,
            compare_at_price_paise=variant.compare_at_price_paise,
            available_quantity=available_quantity(variant),
            product_slug=variant.product.slug,
            product_name=variant.product.name,
            brand=variant.product.brand,
            category_slug=variant.product.category.slug,
            image_url=main_image_url(variant.product.media),
        )
        for variant in variants
    ]
