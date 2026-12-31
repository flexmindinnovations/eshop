"""The section types that a storefront page is built from.

To add a type: add its class here, to the PageSection union, and a component for it in the
storefront (home/home-sections.tsx) and the admin portal (pages/section-types.ts).
"""

import uuid
from collections import Counter
from datetime import datetime
from enum import StrEnum
from typing import Annotated, Literal, Self

from pydantic import BaseModel, Field, StringConstraints, model_validator

from app.core.fields import NO_CONTROL_CHARACTERS

MAX_SECTIONS = 30


def line_type(min_length: int, max_length: int) -> type[str]:
    """One line of text, trimmed."""
    return Annotated[
        str,
        StringConstraints(
            strip_whitespace=True,
            min_length=min_length,
            max_length=max_length,
            pattern=NO_CONTROL_CHARACTERS,
        ),
    ]


SectionTitle = line_type(1, 60)
SectionText = line_type(0, 160)
ButtonLabel = line_type(1, 30)
Slug = Annotated[str, StringConstraints(max_length=220, pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$")]
BudgetPaise = Annotated[int, Field(ge=100, le=100_000_000, multiple_of=100)]


class SectionBase(BaseModel):
    # Made by the admin portal. It stays the same when the section moves.
    id: uuid.UUID
    # Hidden sections stay in the list, so that staff can bring them back later.
    is_visible: bool


class HeroSection(SectionBase):
    """The large banner. The storefront fills it by date, with the festival of the day."""

    type: Literal["hero"]


class CategoryTilesSection(SectionBase):
    """Picture links to every subcategory."""

    type: Literal["category_tiles"]
    title: SectionTitle


class ProductSource(StrEnum):
    ON_SALE = "on_sale"
    NEWEST = "newest"
    CATEGORY = "category"
    PICKED = "picked"


class ProductRowSection(SectionBase):
    """A row of products that scrolls sideways."""

    type: Literal["product_row"]
    title: SectionTitle
    source: ProductSource
    # Only used by the source CATEGORY.
    category_slug: Slug | None
    # Only used by the source PICKED, in the order to show them.
    product_slugs: list[Slug] = Field(max_length=24)

    @model_validator(mode="after")
    def check_source(self) -> Self:
        if self.source == ProductSource.CATEGORY and self.category_slug is None:
            raise ValueError("Choose a category")
        if self.source == ProductSource.PICKED and not self.product_slugs:
            raise ValueError("Choose at least one product")
        if len(set(self.product_slugs)) != len(self.product_slugs):
            raise ValueError("A product can be in a row only once")
        return self


class StageColour(StrEnum):
    ORANGE = "orange"
    PINK = "pink"
    YELLOW = "yellow"
    BLUE = "blue"


class PromoBandSection(SectionBase):
    """A full-width colour field with a few words, a button and one product."""

    type: Literal["promo_band"]
    title: SectionTitle
    text: SectionText
    button_label: ButtonLabel
    # Where the button goes. Null for all products.
    category_slug: Slug | None
    # The product in the picture. Null for no picture.
    product_slug: Slug | None
    colour: StageColour


class DepartmentTabsSection(SectionBase):
    """The newest products of one department at a time. The department names are the heading."""

    type: Literal["department_tabs"]


class RecentlyViewedSection(SectionBase):
    """Products that this shopper opened earlier. Not shown to shoppers who have none."""

    type: Literal["recently_viewed"]


class BudgetLinksSection(SectionBase):
    """Links to everything under a price."""

    type: Literal["budget_links"]
    title: SectionTitle
    amounts_paise: list[BudgetPaise] = Field(min_length=1, max_length=8)

    @model_validator(mode="after")
    def check_amounts(self) -> Self:
        if len(set(self.amounts_paise)) != len(self.amounts_paise):
            raise ValueError("Each amount can be used only once")
        return self


PageSection = Annotated[
    HeroSection
    | CategoryTilesSection
    | ProductRowSection
    | PromoBandSection
    | DepartmentTabsSection
    | RecentlyViewedSection
    | BudgetLinksSection,
    Field(discriminator="type"),
]

# A second one would only repeat the first.
SINGLE_TYPES = {"hero", "category_tiles", "department_tabs", "recently_viewed", "budget_links"}


class PageContent(BaseModel):
    """What a shopper sees, from top to bottom. Hidden sections are left out."""

    sections: list[PageSection]


class PageDraftInput(BaseModel):
    # The revision that these changes started from.
    revision: int = Field(ge=0)
    sections: list[PageSection] = Field(max_length=MAX_SECTIONS)

    @model_validator(mode="after")
    def check_sections(self) -> Self:
        if len({section.id for section in self.sections}) != len(self.sections):
            raise ValueError("Two sections have the same id")
        counts = Counter(section.type for section in self.sections)
        for section_type in SINGLE_TYPES:
            if counts[section_type] > 1:
                raise ValueError(f"A page can have only one section of the type {section_type}")
        return self


class PublishRequest(BaseModel):
    # The draft that the person has seen. A newer one is not published by accident.
    revision: int = Field(ge=0)


class PageProduct(BaseModel):
    """A product that a section names, for its picture and name in the admin portal."""

    slug: str
    name: str
    image_url: str | None
    is_on_sale: bool


class PublishedVersion(BaseModel):
    number: int
    published_at: datetime
    published_by: str
    sections: list[PageSection]


class AdminPage(BaseModel):
    # 0 until somebody saves the first change.
    revision: int
    sections: list[PageSection]
    has_unpublished_changes: bool
    # Null until somebody saves the first change.
    updated_at: datetime | None
    updated_by: str | None
    live_sections: list[PageSection]
    # Newest first. The first one is live. Empty while the shop still has its original page.
    versions: list[PublishedVersion]
    # Every product in the draft that still exists.
    products: list[PageProduct]


class PreviewLink(BaseModel):
    url: str
    expires_at: datetime
