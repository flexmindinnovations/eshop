from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints

# One page of product cards, which is how many the storefront can show.
MAX_WISHLIST_ITEMS = 48

ProductSlug = Annotated[str, StringConstraints(max_length=220, pattern=r"^[a-z0-9-]+$")]


class Wishlist(BaseModel):
    """Product slugs, newest first. The catalogue supplies names, prices and stock."""

    slugs: list[str]


class WishlistMergeRequest(BaseModel):
    """What was saved in the browser before signing in, newest first."""

    slugs: list[ProductSlug] = Field(max_length=MAX_WISHLIST_ITEMS)
