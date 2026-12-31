'use client';

import { useEffect } from 'react';
import { ProductShelfSkeleton } from '../catalog/catalog-skeletons';
import { ProductShelf } from '../catalog/product-shelf';
import { useBrowserStore } from '../core/browser-store';
import { recentlyViewedStore, recordProductView } from './saved-products';
import { useSavedProducts } from './use-saved-products';

/** Remembers that the shopper opened this product. Shows nothing. */
export function RecordProductView({ slug }: { slug: string }) {
  useEffect(() => {
    recordProductView(slug);
  }, [slug]);
  return null;
}

/** Products opened earlier in this browser. Shows nothing until there are some. */
export function RecentlyViewed({ excludedSlug }: { excludedSlug?: string }) {
  const viewed = useBrowserStore(recentlyViewedStore);
  const { products, status } = useSavedProducts(
    viewed.filter((slug) => slug !== excludedSlug),
  );

  if (status === 'loading') {
    return <ProductShelfSkeleton title="Recently viewed" />;
  }
  if (products.length === 0) {
    return null;
  }
  return <ProductShelf title="Recently viewed" products={products} />;
}
