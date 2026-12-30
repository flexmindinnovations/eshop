'use client';

import { Heart } from 'lucide-react';
import { ProductGrid } from '../catalog/product-card';
import { useBrowserStore } from '../core/browser-store';
import { useIsHydrated } from '../core/use-is-hydrated';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Link } from '../ui/link';
import { wishlistStore } from './saved-products';
import { useSavedProducts } from './use-saved-products';

export function WishlistView() {
  const isHydrated = useIsHydrated();
  const savedSlugs = useBrowserStore(wishlistStore);
  const { products, status } = useSavedProducts(savedSlugs);

  if (!isHydrated || status === 'loading') {
    return <WishlistPlaceholder count={savedSlugs.length} />;
  }
  if (status === 'failed') {
    return (
      <Alert variant="danger" role="alert">
        We could not load your wishlist. Please refresh the page.
      </Alert>
    );
  }
  if (products.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-4 py-16 text-center">
        <Heart aria-hidden="true" className="size-12" strokeWidth={1.25} />
        <h2 className="text-xl">Nothing saved yet</h2>
        <p className="text-foreground-muted">
          Tap the heart on a product to keep it here for later.
        </p>
        <Button asChild>
          <Link href="/products">Browse products</Link>
        </Button>
      </Card>
    );
  }
  return <ProductGrid products={products} />;
}

/** Grey tiles in the place of the cards, so the page keeps its shape while they load. */
function WishlistPlaceholder({ count }: { count: number }) {
  return (
    <div role="status" className="min-h-96">
      <span className="sr-only">Loading your wishlist</span>
      <ul
        aria-hidden="true"
        className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-12 md:grid-cols-3 2xl:grid-cols-4"
      >
        {Array.from({ length: count }, (_, index) => (
          <li
            key={index}
            className="aspect-[4/5] animate-pulse rounded-3xl bg-surface-sunken"
          />
        ))}
      </ul>
    </div>
  );
}
