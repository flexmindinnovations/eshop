'use client';

import { ShoppingBag, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import type { CartVariant } from '@eshop/shared-types';
import { formatPrice } from '@eshop/utils';
import { ProductVisual } from '../catalog/product-visual';
import {
  iconButton,
  primaryButton,
  secondaryButton,
} from '../ui/button-styles';
import { QuantityStepper } from '../ui/quantity-stepper';
import { SlideOver } from '../ui/slide-over';
import { useCart } from './cart-provider';
import { getSubtotalPaise, type CartRow } from './cart-rows';
import { useCartRows } from './use-cart-rows';

export function CartDrawer() {
  const { lines, isOpen, closeCart, removeFromCart } = useCart();
  const { rows, hasFailed, retry } = useCartRows(lines, isOpen);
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
    <SlideOver
      isOpen={isOpen}
      onClose={closeCart}
      title="Your cart"
      side="right"
      titleRef={titleRef}
      footer={
        rows.length > 0 ? (
          <CartFooter
            subtotalPaise={isLoading ? null : getSubtotalPaise(rows)}
          />
        ) : undefined
      }
    >
      <p role="status" className="sr-only">
        {announcement}
      </p>

      {hasFailed && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-danger-subtle p-4 text-sm text-danger"
        >
          <p>We could not load the latest prices and stock.</p>
          <button
            type="button"
            className={`${secondaryButton} mt-3`}
            onClick={retry}
          >
            Try again
          </button>
        </div>
      )}

      {rows.length === 0 && <EmptyCart onBrowse={closeCart} />}

      <ul className="divide-y divide-border">
        {rows.map((row) => (
          <li key={row.variantId} className="py-4">
            <CartRowContent
              row={row}
              hasFailed={hasFailed}
              onRemove={handleRemove}
              onNavigate={closeCart}
            />
          </li>
        ))}
      </ul>
    </SlideOver>
  );
}

function EmptyCart({ onBrowse }: { onBrowse: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <ShoppingBag aria-hidden="true" className="size-12" strokeWidth={1.25} />
      <p>Your cart is empty.</p>
      <Link href="/products" className={primaryButton} onClick={onBrowse}>
        Browse products
      </Link>
    </div>
  );
}

function CartFooter({ subtotalPaise }: { subtotalPaise: number | null }) {
  return (
    <>
      <div className="flex items-baseline justify-between">
        <span className="font-semibold">Subtotal</span>
        <span className="price text-xl font-bold">
          {subtotalPaise === null ? '…' : formatPrice(subtotalPaise)}
        </span>
      </div>
      <p className="mt-1 mb-3 text-sm text-foreground-muted">Includes GST</p>
      {/* Replace with a link to /checkout when that page exists. */}
      <button
        type="button"
        aria-disabled="true"
        className={`${primaryButton} w-full`}
      >
        Checkout is coming soon
      </button>
    </>
  );
}

interface CartRowContentProps {
  row: CartRow;
  hasFailed: boolean;
  onRemove: (variantId: string, name: string) => void;
  onNavigate: () => void;
}

function CartRowContent({
  row,
  hasFailed,
  onRemove,
  onNavigate,
}: CartRowContentProps) {
  const { setQuantity } = useCart();

  if (row.status === 'loading') {
    // As tall as a loaded row, so nothing jumps when the details arrive.
    return (
      <div className="flex min-h-30 items-center justify-between gap-4">
        <p className="text-foreground-muted">
          {hasFailed ? 'Details not loaded' : 'Loading item…'}
        </p>
        {hasFailed && (
          <RemoveButton
            name="item"
            onRemove={() => onRemove(row.variantId, 'Item')}
          />
        )}
      </div>
    );
  }

  if (row.status === 'unavailable') {
    return (
      <div className="flex items-center justify-between gap-4">
        <p className="rounded-lg bg-warning-subtle px-3 py-2 text-sm text-warning">
          This item is no longer sold.
        </p>
        <RemoveButton
          name="unavailable item"
          onRemove={() => onRemove(row.variantId, 'Unavailable item')}
        />
      </div>
    );
  }

  const { variant } = row;
  return (
    <div className="flex gap-4">
      <ProductVisual
        categorySlug={variant.category_slug}
        colour={variant.options.Colour}
        className="size-20 shrink-0 rounded-xl"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link
              href={`/products/${variant.product_slug}`}
              className="inline-flex min-h-11 items-center rounded font-semibold hover:underline"
              onClick={onNavigate}
            >
              {variant.product_name}
            </Link>
            <p className="text-sm text-foreground-muted">
              {describeOptions(variant)}
            </p>
          </div>
          <RemoveButton
            name={variant.product_name}
            onRemove={() => onRemove(variant.id, variant.product_name)}
          />
        </div>

        {row.status === 'sold_out' && (
          <p className="mt-2 rounded-lg bg-danger-subtle px-3 py-2 text-sm text-danger">
            Sold out. It is not in your subtotal.
          </p>
        )}

        {row.status === 'ready' && (
          <>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <QuantityStepper
                itemName={variant.product_name}
                quantity={row.quantity}
                max={variant.available_quantity}
                onChange={(quantity) => setQuantity(variant.id, quantity)}
              />
              <span className="price font-semibold">
                {formatPrice(row.totalPaise)}
              </span>
            </div>
            {row.wasLowered && (
              <p className="mt-2 rounded-lg bg-warning-subtle px-3 py-2 text-sm text-warning">
                Quantity lowered. You can order up to{' '}
                {variant.available_quantity} now.
              </p>
            )}
            {!row.wasLowered && row.quantity === variant.available_quantity && (
              <p className="mt-1 text-sm text-foreground-muted">
                This is the most you can order.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function describeOptions(variant: CartVariant): string {
  return Object.entries(variant.options)
    .map(([name, value]) => `${name}: ${value}`)
    .join(', ');
}

function RemoveButton({
  name,
  onRemove,
}: {
  name: string;
  onRemove: () => void;
}) {
  return (
    <button
      type="button"
      className={iconButton}
      aria-label={`Remove ${name} from cart`}
      onClick={onRemove}
    >
      <Trash2 aria-hidden="true" className="size-5" />
    </button>
  );
}
