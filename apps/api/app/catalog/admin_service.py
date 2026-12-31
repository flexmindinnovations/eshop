"""Product and stock management for the admin portal."""

import uuid

from sqlalchemy import ColumnElement, Select, func, or_, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.catalog.admin_schemas import (
    AdminCategory,
    AdminProduct,
    AdminProductList,
    AdminProductQuery,
    AdminProductRow,
    AdminVariant,
    InventoryList,
    InventoryQuery,
    InventoryRow,
    ProductInput,
    StockLevel,
    VariantInput,
)
from app.catalog.models import Category, InventoryItem, Product, ProductVariant
from app.catalog.service import build_media_items, main_image_url, variant_order
from app.core.errors import ConflictError, NotFoundError
from app.outbox.service import add_event

# Available units at or below this count as low stock.
LOW_STOCK_THRESHOLD = 5

MAX_UNITS_ON_HAND = 2_000_000_000

# A variant without a stock row has no stock.
ON_HAND = func.coalesce(InventoryItem.quantity_on_hand, 0)
RESERVED = func.coalesce(InventoryItem.quantity_reserved, 0)
AVAILABLE = ON_HAND - RESERVED


async def list_categories(session: AsyncSession) -> list[AdminCategory]:
    """Every category with its parents in the name, sorted so that children follow parents."""
    categories = list(await session.scalars(select(Category)))
    categories_by_id = {category.id: category for category in categories}

    result = []
    for category in categories:
        names = [category.name]
        visited = {category.id}
        parent = categories_by_id.get(category.parent_id)
        # The visited check stops a loop in the data from running forever.
        while parent is not None and parent.id not in visited:
            names.insert(0, parent.name)
            visited.add(parent.id)
            parent = categories_by_id.get(parent.parent_id)
        result.append(
            AdminCategory(
                id=category.id,
                slug=category.slug,
                path=" / ".join(names),
                is_active=category.is_active,
            )
        )
    return sorted(result, key=lambda category: category.path)


async def list_products(session: AsyncSession, query: AdminProductQuery) -> AdminProductList:
    conditions: list[ColumnElement[bool]] = []
    if query.status is not None:
        conditions.append(Product.status == query.status)
    if query.q is not None:
        products_with_sku = select(ProductVariant.product_id).where(
            ProductVariant.sku.icontains(query.q, autoescape=True)
        )
        conditions.append(
            or_(
                Product.name.icontains(query.q, autoescape=True),
                Product.brand.icontains(query.q, autoescape=True),
                Product.id.in_(products_with_sku),
            )
        )

    total = await session.scalar(select(func.count(Product.id)).where(*conditions))

    rows = await session.execute(
        select(
            Product,
            Category.name,
            func.count(ProductVariant.id),
            func.min(ProductVariant.price_paise),
            func.max(ProductVariant.price_paise),
            func.coalesce(func.sum(AVAILABLE), 0),
        )
        .join(Category, Category.id == Product.category_id)
        .outerjoin(ProductVariant, ProductVariant.product_id == Product.id)
        .outerjoin(InventoryItem, InventoryItem.variant_id == ProductVariant.id)
        .where(*conditions)
        .options(selectinload(Product.media))
        .group_by(Product.id, Category.name)
        # The id comes last, so no product repeats or goes missing between pages.
        .order_by(Product.updated_at.desc(), Product.name, Product.id)
        .limit(query.page_size)
        .offset((query.page - 1) * query.page_size)
    )

    items = []
    for product, category_name, variant_count, min_price, max_price, available in rows:
        items.append(
            AdminProductRow(
                id=product.id,
                name=product.name,
                slug=product.slug,
                brand=product.brand,
                category_name=category_name,
                status=product.status,
                variant_count=variant_count,
                min_price_paise=min_price,
                max_price_paise=max_price,
                available_quantity=available,
                image_url=main_image_url(product.media),
                updated_at=product.updated_at,
            )
        )
    return AdminProductList(
        items=items, total=total or 0, page=query.page, page_size=query.page_size
    )


async def get_product(session: AsyncSession, product_id: uuid.UUID) -> AdminProduct:
    product = await session.scalar(
        select(Product)
        .where(Product.id == product_id)
        .options(
            selectinload(Product.variants).selectinload(ProductVariant.inventory_item),
            selectinload(Product.media),
        )
        # Read current values, even for a product this session has already loaded.
        .execution_options(populate_existing=True)
    )
    if product is None:
        raise NotFoundError("Product not found")

    variants = []
    for variant in sorted(product.variants, key=variant_order):
        stock = variant.inventory_item
        variants.append(
            AdminVariant(
                id=variant.id,
                sku=variant.sku,
                name=variant.name,
                options=variant.options,
                price_paise=variant.price_paise,
                compare_at_price_paise=variant.compare_at_price_paise,
                is_active=variant.is_active,
                quantity_on_hand=stock.quantity_on_hand if stock is not None else 0,
                quantity_reserved=stock.quantity_reserved if stock is not None else 0,
            )
        )
    return AdminProduct(
        id=product.id,
        category_id=product.category_id,
        name=product.name,
        slug=product.slug,
        brand=product.brand,
        description=product.description,
        status=product.status,
        created_at=product.created_at,
        updated_at=product.updated_at,
        variants=variants,
        media=build_media_items(product.media),
    )


def add_product_changed_event(session: AsyncSession, product_id: uuid.UUID) -> None:
    """Record that the search index needs this product again. Saved with the change itself."""
    add_event(session, "product.changed", "product", product_id)


async def commit_catalog_change(session: AsyncSession) -> None:
    """Commit, and explain the rules that only the database can check."""
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        message = str(error.orig)
        if "uq_products_slug" in message:
            raise ConflictError("Another product already uses this web address") from error
        if "uq_product_variants_sku" in message:
            raise ConflictError("Another variant already uses this SKU") from error
        if "fk_products_category_id_categories" in message:
            raise ConflictError("This category no longer exists") from error
        raise


async def create_product(session: AsyncSession, data: ProductInput) -> AdminProduct:
    product = Product(id=uuid.uuid4(), **data.model_dump())
    session.add(product)
    add_product_changed_event(session, product.id)
    await commit_catalog_change(session)
    return await get_product(session, product.id)


async def update_product(
    session: AsyncSession, product_id: uuid.UUID, data: ProductInput
) -> AdminProduct:
    product = await session.get(Product, product_id)
    if product is None:
        raise NotFoundError("Product not found")

    product.category_id = data.category_id
    product.name = data.name
    product.slug = data.slug
    product.brand = data.brand
    product.description = data.description
    product.status = data.status
    add_product_changed_event(session, product_id)
    await commit_catalog_change(session)
    return await get_product(session, product_id)


def variant_name(options: dict[str, str]) -> str:
    """The name shown on orders, for example "Navy / M"."""
    if not options:
        return "Standard"
    # 200 is the length of the database column.
    return " / ".join(options.values())[:200]


async def create_variant(
    session: AsyncSession, product_id: uuid.UUID, data: VariantInput
) -> AdminProduct:
    if await session.get(Product, product_id) is None:
        raise NotFoundError("Product not found")

    session.add(
        ProductVariant(
            product_id=product_id,
            name=variant_name(data.options),
            inventory_item=InventoryItem(),
            **data.model_dump(),
        )
    )
    add_product_changed_event(session, product_id)
    await commit_catalog_change(session)
    return await get_product(session, product_id)


async def update_variant(
    session: AsyncSession, variant_id: uuid.UUID, data: VariantInput
) -> AdminProduct:
    variant = await session.get(ProductVariant, variant_id)
    if variant is None:
        raise NotFoundError("Variant not found")

    variant.sku = data.sku
    variant.name = variant_name(data.options)
    variant.options = data.options
    variant.price_paise = data.price_paise
    variant.compare_at_price_paise = data.compare_at_price_paise
    variant.is_active = data.is_active
    add_product_changed_event(session, variant.product_id)
    await commit_catalog_change(session)
    return await get_product(session, variant.product_id)


def select_inventory() -> Select:
    return (
        select(
            ProductVariant.id,
            Product.id,
            Product.name,
            ProductVariant.name,
            ProductVariant.sku,
            ON_HAND,
            RESERVED,
        )
        .join(Product, Product.id == ProductVariant.product_id)
        .outerjoin(InventoryItem, InventoryItem.variant_id == ProductVariant.id)
    )


def build_inventory_row(row: tuple) -> InventoryRow:
    variant_id, product_id, product_name, name, sku, on_hand, reserved = row
    available = on_hand - reserved
    if available <= 0:
        level = StockLevel.OUT
    elif available <= LOW_STOCK_THRESHOLD:
        level = StockLevel.LOW
    else:
        level = None
    return InventoryRow(
        variant_id=variant_id,
        product_id=product_id,
        product_name=product_name,
        variant_name=name,
        sku=sku,
        quantity_on_hand=on_hand,
        quantity_reserved=reserved,
        available_quantity=available,
        level=level,
    )


async def list_inventory(session: AsyncSession, query: InventoryQuery) -> InventoryList:
    conditions: list[ColumnElement[bool]] = []
    if query.q is not None:
        conditions.append(
            or_(
                Product.name.icontains(query.q, autoescape=True),
                ProductVariant.sku.icontains(query.q, autoescape=True),
            )
        )
    if query.level == StockLevel.OUT:
        conditions.append(AVAILABLE <= 0)
    elif query.level == StockLevel.LOW:
        conditions.append(AVAILABLE.between(1, LOW_STOCK_THRESHOLD))

    matches = select_inventory().where(*conditions)
    total = await session.scalar(
        select(func.count()).select_from(
            matches.with_only_columns(ProductVariant.id).order_by(None).subquery()
        )
    )
    rows = await session.execute(
        matches.order_by(Product.name, ProductVariant.sku)
        .limit(query.page_size)
        .offset((query.page - 1) * query.page_size)
    )
    return InventoryList(
        items=[build_inventory_row(row) for row in rows],
        total=total or 0,
        page=query.page,
        page_size=query.page_size,
    )


async def adjust_stock(session: AsyncSession, variant_id: uuid.UUID, change: int) -> InventoryRow:
    """Add or remove units in one conditional UPDATE.

    The condition is checked and the change made in a single step, so a checkout running at the
    same time can never leave more units reserved than exist.
    """
    if await session.get(ProductVariant, variant_id) is None:
        raise NotFoundError("Variant not found")

    # Give a variant without a stock row an empty one. Does nothing when it has one.
    await session.execute(
        insert(InventoryItem)
        .values(variant_id=variant_id)
        .on_conflict_do_nothing(index_elements=[InventoryItem.variant_id])
    )

    new_quantity = InventoryItem.quantity_on_hand + change
    changed_id = await session.scalar(
        update(InventoryItem)
        .where(
            InventoryItem.variant_id == variant_id,
            new_quantity >= InventoryItem.quantity_reserved,
            new_quantity <= MAX_UNITS_ON_HAND,
        )
        .values(quantity_on_hand=new_quantity)
        .returning(InventoryItem.id)
        .execution_options(synchronize_session=False)
    )
    if changed_id is None:
        await session.rollback()
        if change > 0:
            raise ConflictError("That is more stock than the system can hold")
        raise ConflictError("Not enough free stock to remove. Some units are held for orders.")

    row = (await session.execute(select_inventory().where(ProductVariant.id == variant_id))).one()
    await session.commit()
    return build_inventory_row(row)
