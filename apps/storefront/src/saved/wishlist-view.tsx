'use client';

import { Heart } from 'lucide-react';
import Link from 'next/link';
import { ProductGrid } from '../catalog/product-card';
import { useBrowserStore } from '../core/browser-store';
import { useIsHydrated } from '../core/use-is-hydrated';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { wishlistStore } from './saved-products';
import { useSavedProducts } from './use-saved-products';

export function WishlistView() {
  const isHydrated = useIsHydrated();
  const { products, status } = useSavedProducts(useBrowserStore(wishlistStore));

  if (!isHydrated || status === 'loading') {
    return <p className="py-16 text-center">Loading your wishlist…</p>;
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
