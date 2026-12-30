'use client';

import { useEffect, useState } from 'react';
import type { ProductCard } from '@eshop/shared-types';
import { fetchProductsBySlug } from '../catalog/api';
import { useRefreshCount } from '../core/refresh';

interface SavedProductsResult {
  products: ProductCard[];
  status: 'loading' | 'ready' | 'failed';
}

/** Loads the cards for a list of slugs that was saved in the browser. */
export function useSavedProducts(slugs: string[]): SavedProductsResult {
  const [products, setProducts] = useState<ProductCard[]>([]);
  // Which slugs the last answer was for. Null until the first answer.
  const [answeredKey, setAnsweredKey] = useState<string | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const refreshCount = useRefreshCount();
  const key = slugs.join(',');

  useEffect(() => {
    if (key === '') {
      return;
    }
    const request = new AbortController();

    async function load() {
      try {
        setProducts(await fetchProductsBySlug(key.split(','), request.signal));
        setHasFailed(false);
        setAnsweredKey(key);
      } catch (error) {
        if (!request.signal.aborted) {
          console.error('Could not load the saved products', error);
          setHasFailed(true);
          setAnsweredKey(key);
        }
      }
    }

    void load();
    return () => request.abort();
  }, [key, refreshCount]);

  // A product removed from the list disappears at once, without waiting for the API.
  const shown = products.filter((product) => slugs.includes(product.slug));

  if (key === '') {
    return { products: [], status: 'ready' };
  }
  if (answeredKey === key) {
    return { products: shown, status: hasFailed ? 'failed' : 'ready' };
  }
  return { products: shown, status: shown.length > 0 ? 'ready' : 'loading' };
}
