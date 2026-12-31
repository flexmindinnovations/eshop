'use client';

import { Heart } from 'lucide-react';
import { ProductGrid } from '../catalog/product-card';
import { cn } from '../core/cn';
import { useBrowserStore } from '../core/browser-store';
import { hasSignedInStore } from '../auth/auth-session';
import { useIsHydrated } from '../core/use-is-hydrated';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Link } from '../ui/link';
import { wishlistStore } from './saved-products';
import { useSavedProducts } from './use-saved-products';

/** No filters sit beside this grid, so it has room for one more column. */
const WISHLIST_COLUMNS = 'md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6';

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
      <Card className="flex flex-col items-center gap-4 py-12 text-center">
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
  return (
    <>
      <SignInHint />
      <ProductGrid products={products} className={WISHLIST_COLUMNS} />
    </>
  );
}

/** Tells guests that their list stays in this browser. */
function SignInHint() {
  const hasSignedIn = useBrowserStore(hasSignedInStore);
  if (hasSignedIn) {
    return null;
  }
  return (
    <p className="mb-3 text-foreground-muted">
      <Button asChild variant="link" size="text" className="-ml-2">
        <Link href="/sign-in?returnTo=/wishlist">Sign in</Link>
      </Button>
      to see your wishlist on all your devices.
    </p>
  );
}

/** Grey tiles in the place of the cards, so the page keeps its shape while they load. */
function WishlistPlaceholder({ count }: { count: number }) {
  return (
    <div role="status" className="min-h-96">
      <span className="sr-only">Loading your wishlist</span>
      <ul
        aria-hidden="true"
        className={cn(
          'grid grid-cols-2 gap-x-2 gap-y-5 sm:gap-x-4 sm:gap-y-6',
          WISHLIST_COLUMNS,
        )}
      >
        {Array.from({ length: count }, (_, index) => (
          <li
            key={index}
            className="aspect-square animate-pulse rounded-xl bg-surface-sunken"
          />
        ))}
      </ul>
    </div>
  );
}
