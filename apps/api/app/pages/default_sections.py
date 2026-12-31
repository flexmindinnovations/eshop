"""The home page as the shop starts out with. It is live until staff publish their own."""

import uuid

from app.pages.models import PageKey
from app.pages.schemas import (
    BudgetLinksSection,
    CategoryTilesSection,
    DepartmentTabsSection,
    HeroSection,
    PageSection,
    ProductRowSection,
    ProductSource,
    PromoBandSection,
    RecentlyViewedSection,
    StageColour,
)


def section_id(number: int) -> uuid.UUID:
    # Fixed ids, so that every request describes the same sections.
    return uuid.UUID(int=number, version=4)


DEFAULT_SECTIONS: dict[PageKey, list[PageSection]] = {
    PageKey.HOME: [
        HeroSection(id=section_id(1), is_visible=True, type="hero"),
        CategoryTilesSection(
            id=section_id(2), is_visible=True, type="category_tiles", title="Shop by category"
        ),
        ProductRowSection(
            id=section_id(3),
            is_visible=True,
            type="product_row",
            title="On offer now",
            source=ProductSource.ON_SALE,
            category_slug=None,
            product_slugs=[],
        ),
        PromoBandSection(
            id=section_id(4),
            is_visible=True,
            type="promo_band",
            title="Cookware that lasts",
            text="Cast iron and triply steel for gas and induction.",
            button_label="Shop cookware",
            category_slug="cookware",
            product_slug="pre-seasoned-cast-iron-kadhai",
            colour=StageColour.YELLOW,
        ),
        DepartmentTabsSection(id=section_id(5), is_visible=True, type="department_tabs"),
        RecentlyViewedSection(id=section_id(6), is_visible=True, type="recently_viewed"),
        BudgetLinksSection(
            id=section_id(7),
            is_visible=True,
            type="budget_links",
            title="Shop by budget",
            amounts_paise=[99_900, 199_900, 299_900, 499_900],
        ),
    ],
}
