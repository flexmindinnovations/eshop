import { cache } from 'react';
import type {
  CartVariant,
  CategorySummary,
  ProductCard,
  ProductDetail,
  ProductListResponse,
} from '@eshop/shared-types';
import { ApiError, getJson } from '../core/api-client';
import {
  EMPTY_FILTERS,
  toApiQuery,
  type ProductFilters,
} from './product-filters';

// The most products the API returns at once.
const MAX_PAGE_SIZE = 48;
const SUGGESTION_COUNT = 6;
// Categories carry no prices or stock, and every page needs them for its header.
const CATEGORIES_CACHE_SECONDS = 300;

// cache() shares one request between the layout, the page and its metadata.
export const fetchCategories = cache((): Promise<CategorySummary[]> => {
  return getJson<CategorySummary[]>('/catalog/categories', {
    cacheSeconds: CATEGORIES_CACHE_SECONDS,
  });
});

/** One page of products, with the total and the filters that can narrow it further. */
export function fetchProducts(
  filters: ProductFilters,
  pageSize: number,
): Promise<ProductListResponse> {
  const query = toApiQuery(filters);
  query.set('page_size', String(pageSize));
  return getJson<ProductListResponse>(`/catalog/products?${query}`);
}

/** Only the products. Much quicker than `fetchProducts`, because the API counts no filters. */
export function fetchProductCards(
  filters: ProductFilters,
  pageSize: number,
  signal?: AbortSignal,
): Promise<ProductCard[]> {
  const query = toApiQuery(filters);
  query.set('page_size', String(pageSize));
  return getJson<ProductCard[]>(`/catalog/product-cards?${query}`, { signal });
}

/** Cards for these products, in the given order. Ones no longer on sale are left out. */
export async function fetchProductsBySlug(
  slugs: string[],
  signal?: AbortSignal,
): Promise<ProductCard[]> {
  const query = new URLSearchParams({ page_size: String(MAX_PAGE_SIZE) });
  for (const slug of slugs.slice(0, MAX_PAGE_SIZE)) {
    query.append('slug', slug);
  }
  const products = await getJson<ProductCard[]>(
    `/catalog/product-cards?${query}`,
    { signal },
  );
  return products.sort(
    (first, second) => slugs.indexOf(first.slug) - slugs.indexOf(second.slug),
  );
}

/** Matches for the text in the search box, while the shopper is still typing. */
export function fetchSuggestions(
  search: string,
  signal: AbortSignal,
): Promise<ProductCard[]> {
  return fetchProductCards(
    { ...EMPTY_FILTERS, search },
    SUGGESTION_COUNT,
    signal,
  );
}

/** The product, or null when nothing on sale has this slug. */
export const fetchProduct = cache(
  async (slug: string): Promise<ProductDetail | null> => {
    try {
      return await getJson<ProductDetail>(
        `/catalog/products/${encodeURIComponent(slug)}`,
      );
    } catch (error) {
      // 422 means the slug has characters that no product slug can have.
      if (
        error instanceof ApiError &&
        (error.status === 404 || error.status === 422)
      ) {
        return null;
      }
      throw error;
    }
  },
);

export function fetchCartVariants(
  variantIds: string[],
  signal: AbortSignal,
): Promise<CartVariant[]> {
  const query = new URLSearchParams();
  for (const variantId of variantIds) {
    query.append('id', variantId);
  }
  return getJson<CartVariant[]>(`/catalog/variants?${query}`, { signal });
}
