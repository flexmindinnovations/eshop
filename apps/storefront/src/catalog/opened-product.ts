'use client';

import type { ProductCard } from '@eshop/shared-types';

let openedProduct: ProductCard | null = null;

/** Keeps the card that the shopper pressed, until the full product has loaded. */
export function rememberOpenedProduct(product: ProductCard) {
  openedProduct = product;
}

/** The pressed card, or null when the shopper came to this product another way. */
export function getOpenedProduct(slug: string): ProductCard | null {
  return openedProduct?.slug === slug ? openedProduct : null;
}
