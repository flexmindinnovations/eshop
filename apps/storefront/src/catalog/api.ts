import { cache } from 'react';
import type {
  CartVariant,
  CategorySummary,
  ProductDetail,
  ProductListResponse,
} from '@eshop/shared-types';
import { ApiError, getJson } from '../core/api-client';
import { toApiQuery, type ProductFilters } from './product-filters';

// cache() shares one request between the layout, the page and its metadata.
export const fetchCategories = cache((): Promise<CategorySummary[]> => {
  return getJson<CategorySummary[]>('/catalog/categories');
});

export function fetchProducts(
  filters: ProductFilters,
  pageSize: number,
): Promise<ProductListResponse> {
  const query = toApiQuery(filters);
  query.set('page_size', String(pageSize));
  return getJson<ProductListResponse>(`/catalog/products?${query}`);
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
  return getJson<CartVariant[]>(`/catalog/variants?${query}`, signal);
}
