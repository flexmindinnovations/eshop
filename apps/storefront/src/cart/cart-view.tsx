'use client';

import { useRef, useState } from 'react';
import { formatPrice } from '@eshop/utils';
import { useIsHydrated } from '../core/use-is-hydrated';
import { PincodeCheck } from '../delivery/pincode-check';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Link } from '../ui/link';
import { PriceSkeleton } from '../ui/skeleton';
import { CartLines, CartLineSkeleton } from './cart-line';
import { CartLoadError, EmptyCart } from './cart-messages';
import { useCart } from './cart-provider';
import { getCartTotals, type CartTotals } from './cart-rows';
import { useCartRows } from './use-cart-rows';

/** The full cart page: the items on the left and the price summary on the right. */
export function CartView() {
  const isHydrated = useIsHydrated();
  const { lines, removeFromCart } = useCart();
  const { rows, hasFailed, retry } = useCartRows(lines, true, true);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [announcement, setAnnouncement] = useState('');

  const isLoading = rows.some((row) => row.status === 'loading');

  function handleRemove(variantId: string, name: string) {
    removeFromCart(variantId);
    setAnnouncement(`${name} removed from your cart`);
    // The pressed button is gone, so give focus a new place.
    headingRef.current?.focus();
  }

  return (
    <>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-1 mb-4 text-4xl focus-visible:shadow-none focus-visible:outline-none"
      >
        Your cart
      </h1>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {hasFailed && <CartLoadError onRetry={retry} />}

      {/* The server cannot know what is in the cart, so it shows one row. */}
      {!isHydrated && (
        <div className="border-y border-border py-3 lg:mr-98">
          <CartLineSkeleton />
        </div>
      )}
      {isHydrated && rows.length === 0 && (
        <Card>
          <EmptyCart />
        </Card>
      )}
      {isHydrated && rows.length > 0 && (
        <div className="grid grid-cols-1 items-start gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="border-y border-border">
            <CartLines
              rows={rows}
              hasFailed={hasFailed}
              onRemove={handleRemove}
            />
          </div>
          <div className="space-y-3 lg:sticky lg:top-below-header">
            <PriceSummary
              totals={isLoading ? null : getCartTotals(rows)}
              hasFailed={hasFailed}
            />
            <Card>
              <h2 className="mb-2 text-xl">Delivery</h2>
              <PincodeCheck />
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

/** `totals` is null while prices are loading. */
function PriceSummary({
  totals,
  hasFailed,
}: {
  totals: CartTotals | null;
  hasFailed: boolean;
}) {
  const savings =
    totals === null ? 0 : totals.fullPricePaise - totals.subtotalPaise;

  return (
    <Card>
      <h2 className="mb-3 text-xl">Price details</h2>
      <dl className="price space-y-2">
        <div className="flex justify-between">
          <dt>
            Price{' '}
            {totals !== null &&
              `(${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'items'})`}
          </dt>
          <dd>
            {totals === null ? (
              <PriceSkeleton hasFailed={hasFailed} />
            ) : (
              formatPrice(totals.fullPricePaise)
            )}
          </dd>
        </div>
        {savings > 0 && (
          <div className="flex justify-between text-offer">
            <dt>Discount</dt>
            <dd>−{formatPrice(savings)}</dd>
          </div>
        )}
        <div className="flex justify-between border-t border-border pt-3 text-lg font-semibold">
          <dt>Subtotal</dt>
          <dd>
            {totals === null ? (
              <PriceSkeleton hasFailed={hasFailed} />
            ) : (
              formatPrice(totals.subtotalPaise)
            )}
          </dd>
        </div>
      </dl>
      <p className="mt-1 mb-5 text-sm text-foreground-muted">Includes GST</p>
      {totals !== null && totals.itemCount === 0 ? (
        <p>Nothing in your cart can be ordered right now.</p>
      ) : (
        <Button asChild size="large" className="w-full">
          <Link href="/checkout">Checkout</Link>
        </Button>
      )}
    </Card>
  );
}
