'use client';

import { Heart } from 'lucide-react';
import { ProductGridSkeleton } from '../catalog/catalog-skeletons';
import { ProductGrid } from '../catalog/product-card';
import { useBrowserStore } from '../core/browser-store';
import { hasSignedInStore } from '../auth/auth-session';
import { useIsHydrated } from '../core/use-is-hydrated';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Link } from '../ui/link';
import { LoadingArea } from '../ui/skeleton';
import { wishlistStore } from './saved-products';
import { useSavedProducts } from './use-saved-products';

/** No filters sit beside this grid, so it has room for one more column. */
const WISHLIST_COLUMNS = 'md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6';

const UNKNOWN_COUNT = 2;

export function WishlistView() {
  const isHydrated = useIsHydrated();
  const savedSlugs = useBrowserStore(wishlistStore);
  const { products, status } = useSavedProducts(savedSlugs);

  if (!isHydrated || status === 'loading') {
    // The server cannot know how many products are saved in the browser.
    const count = isHydrated ? savedSlugs.length : UNKNOWN_COUNT;
    return (
      <LoadingArea label="Loading your wishlist" className="min-h-96">
        <ProductGridSkeleton count={count} className={WISHLIST_COLUMNS} />
      </LoadingArea>
    );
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
      </Button>{' '}
      to see your wishlist on all your devices.
    </p>
  );
}
