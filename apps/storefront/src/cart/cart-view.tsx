'use client';

import { useRef, useState } from 'react';
import { formatPrice } from '@eshop/utils';
import { useIsHydrated } from '../core/use-is-hydrated';
import { PincodeCheck } from '../delivery/pincode-check';
import { Card } from '../ui/card';
import { CartLines } from './cart-line';
import { CartLoadError, CheckoutButton, EmptyCart } from './cart-messages';
import { useCart } from './cart-provider';
import { getCartTotals, type CartTotals } from './cart-rows';
import { useCartRows } from './use-cart-rows';

/** The full cart page: the items on the left and the price summary on the right. */
export function CartView() {
  const isHydrated = useIsHydrated();
  const { lines, removeFromCart } = useCart();
  const { rows, hasFailed, retry } = useCartRows(lines, true);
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
        className="mt-4 mb-10 text-5xl focus-visible:shadow-none focus-visible:outline-none"
      >
        Your cart
      </h1>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {hasFailed && <CartLoadError onRetry={retry} />}

      {!isHydrated && <p className="py-16 text-center">Loading your cart…</p>}
      {isHydrated && rows.length === 0 && (
        <Card>
          <EmptyCart />
        </Card>
      )}
      {isHydrated && rows.length > 0 && (
        <div className="grid grid-cols-1 items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_26rem]">
          <div className="border-y border-border">
            <CartLines
              rows={rows}
              hasFailed={hasFailed}
              onRemove={handleRemove}
            />
          </div>
          <div className="space-y-4 lg:sticky lg:top-24">
            <PriceSummary totals={isLoading ? null : getCartTotals(rows)} />
            <Card>
              <h2 className="mb-4 text-xl">Delivery</h2>
              <PincodeCheck />
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

/** `totals` is null while prices are loading. */
function PriceSummary({ totals }: { totals: CartTotals | null }) {
  const savings =
    totals === null ? 0 : totals.fullPricePaise - totals.subtotalPaise;

  return (
    <Card>
      <h2 className="mb-5 text-xl">Price details</h2>
      <dl className="price space-y-3">
        <div className="flex justify-between">
          <dt>
            Price{' '}
            {totals !== null &&
              `(${totals.itemCount} ${totals.itemCount === 1 ? 'item' : 'items'})`}
          </dt>
          <dd>{totals === null ? '…' : formatPrice(totals.fullPricePaise)}</dd>
        </div>
        {savings > 0 && (
          <div className="flex justify-between text-offer">
            <dt>Discount</dt>
            <dd>−{formatPrice(savings)}</dd>
          </div>
        )}
        <div className="flex justify-between border-t border-border pt-3 text-lg font-semibold">
          <dt>Subtotal</dt>
          <dd>{totals === null ? '…' : formatPrice(totals.subtotalPaise)}</dd>
        </div>
      </dl>
      <p className="mt-1 mb-5 text-sm text-foreground-muted">Includes GST</p>
      <CheckoutButton />
    </Card>
  );
}
