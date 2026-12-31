'use client';

import { useRef, useState } from 'react';
import { formatPrice } from '@eshop/utils';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { Sheet } from '../ui/sheet';
import { PriceSkeleton } from '../ui/skeleton';
import { CartLines } from './cart-line';
import { CartLoadError, EmptyCart } from './cart-messages';
import { useCart } from './cart-provider';
import { getCartTotals } from './cart-rows';
import { useCartRows } from './use-cart-rows';

export function CartDrawer() {
  const { lines, isOpen, closeCart, removeFromCart } = useCart();
  const { rows, hasFailed, retry } = useCartRows(lines, isOpen, true);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [announcement, setAnnouncement] = useState('');

  const isLoading = rows.some((row) => row.status === 'loading');

  function handleRemove(variantId: string, name: string) {
    removeFromCart(variantId);
    setAnnouncement(`${name} removed from your cart`);
    // The pressed button is gone, so give focus a new place.
    titleRef.current?.focus();
  }

  return (
    <Sheet
      isOpen={isOpen}
      onClose={closeCart}
      title="Your cart"
      side="right"
      titleRef={titleRef}
      footer={
        rows.length > 0 ? (
          <>
            <div className="flex items-baseline justify-between">
              <span className="font-semibold">Subtotal</span>
              <span className="price text-xl font-bold">
                {isLoading ? (
                  <PriceSkeleton hasFailed={hasFailed} />
                ) : (
                  formatPrice(getCartTotals(rows).subtotalPaise)
                )}
              </span>
            </div>
            <p className="mt-1 mb-3 text-sm text-foreground-muted">
              Includes GST
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button asChild variant="outline" size="large">
                <Link href="/cart" onClick={closeCart}>
                  View cart
                </Link>
              </Button>
              <Button asChild size="large">
                <Link href="/checkout" onClick={closeCart}>
                  Checkout
                </Link>
              </Button>
            </div>
          </>
        ) : undefined
      }
    >
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {hasFailed && <CartLoadError onRetry={retry} />}
      {rows.length === 0 && <EmptyCart onBrowse={closeCart} />}
      <CartLines
        rows={rows}
        hasFailed={hasFailed}
        onRemove={handleRemove}
        onNavigate={closeCart}
      />
    </Sheet>
  );
}
