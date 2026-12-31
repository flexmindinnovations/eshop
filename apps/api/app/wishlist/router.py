"""The wishlist of a signed-in shopper. Every answer holds the whole list."""

from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.auth.dependencies import SessionDependency, require_customer
from app.auth.models import AuthSession
from app.wishlist import service
from app.wishlist.schemas import ProductSlug, Wishlist, WishlistMergeRequest

router = APIRouter(
    prefix="/account/wishlist",
    tags=["account"],
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Not signed in"}},
)

Customer = Annotated[AuthSession, Depends(require_customer)]


@router.get("", operation_id="getWishlist")
async def get_wishlist(customer: Customer, session: SessionDependency) -> Wishlist:
    return await service.load_wishlist(session, customer.user_id)


@router.post("/merge", operation_id="mergeWishlist")
async def merge_wishlist(
    body: WishlistMergeRequest, customer: Customer, session: SessionDependency
) -> Wishlist:
    """Add what was saved before signing in. Products that are no longer on sale are skipped."""
    await service.add_products(session, customer.user_id, body.slugs)
    return await service.load_wishlist(session, customer.user_id)


@router.put(
    "/{slug}",
    operation_id="addToWishlist",
    responses={status.HTTP_404_NOT_FOUND: {"description": "No product on sale has this slug"}},
)
async def add_to_wishlist(
    slug: ProductSlug, customer: Customer, session: SessionDependency
) -> Wishlist:
    await service.add_product(session, customer.user_id, slug)
    return await service.load_wishlist(session, customer.user_id)


@router.delete("/{slug}", operation_id="removeFromWishlist")
async def remove_from_wishlist(
    slug: ProductSlug, customer: Customer, session: SessionDependency
) -> Wishlist:
    await service.remove_product(session, customer.user_id, slug)
    return await service.load_wishlist(session, customer.user_id)
