'use client';

import { Trash2 } from 'lucide-react';
import type { CartVariant } from '@eshop/shared-types';
import { ProductPrice } from '../catalog/product-price';
import { ProductVisual } from '../catalog/product-visual';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { QuantityStepper } from '../ui/quantity-stepper';
import { LoadingArea, Skeleton } from '../ui/skeleton';
import { useCart } from './cart-provider';
import type { CartRow } from './cart-rows';

interface CartLinesProps {
  rows: CartRow[];
  /** True when the API did not answer, so loading rows will not finish. */
  hasFailed: boolean;
  onRemove: (variantId: string, name: string) => void;
  /** Called when the shopper follows a product link. The drawer closes on it. */
  onNavigate?: () => void;
}

/** The items of the cart, shown the same way in the drawer and on the cart page. */
export function CartLines({ rows, ...props }: CartLinesProps) {
  return (
    <ul className="divide-y divide-border">
      {rows.map((row) => (
        <li key={row.variantId} className="py-3">
          <CartLineContent row={row} {...props} />
        </li>
      ))}
    </ul>
  );
}

function CartLineContent({
  row,
  hasFailed,
  onRemove,
  onNavigate,
}: Omit<CartLinesProps, 'rows'> & { row: CartRow }) {
  const { setQuantity } = useCart();

  if (row.status === 'loading') {
    if (!hasFailed) {
      return <CartLineSkeleton />;
    }
    return (
      <div className="flex min-h-32 items-center justify-between gap-4">
        <p className="text-foreground-muted">Details not loaded</p>
        <RemoveButton
          name="item"
          onRemove={() => onRemove(row.variantId, 'Item')}
        />
      </div>
    );
  }

  if (row.status === 'unavailable') {
    return (
      <div className="flex items-center justify-between gap-4">
        <Alert>This item is no longer sold.</Alert>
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
        productSlug={variant.product_slug}
        imageUrl={variant.image_url}
        colour={variant.options.Colour}
        className="size-20 shrink-0 rounded-lg sm:size-24"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link
              href={`/products/${variant.product_slug}`}
              className="inline-flex min-h-control items-center rounded-md leading-snug font-medium hover:underline"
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
          <Alert variant="danger" className="mt-2">
            Sold out. It is not in your subtotal.
          </Alert>
        )}

        {row.status === 'ready' && (
          <>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <QuantityStepper
                itemName={variant.product_name}
                quantity={row.quantity}
                max={variant.available_quantity}
                onChange={(quantity) => setQuantity(variant.id, quantity)}
              />
              <ProductPrice
                pricePaise={row.totalPaise}
                compareAtPricePaise={
                  variant.compare_at_price_paise === null
                    ? null
                    : variant.compare_at_price_paise * row.quantity
                }
              />
            </div>
            {row.wasLowered && (
              <Alert className="mt-2">
                Quantity lowered. You can order up to{' '}
                {variant.available_quantity} now.
              </Alert>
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

/** As tall as a loaded row, so nothing jumps when the details arrive. */
export function CartLineSkeleton() {
  return (
    <LoadingArea label="Loading item" className="flex min-h-32 gap-4">
      <Skeleton className="size-20 shrink-0 rounded-lg sm:size-24" />
      <div className="flex-1">
        <Skeleton className="mt-3 h-4 w-3/5" />
        <Skeleton className="mt-3 h-3.5 w-2/5" />
        <div className="mt-6 flex items-center justify-between gap-4">
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-5 w-20" />
        </div>
      </div>
    </LoadingArea>
  );
}

export function describeOptions(variant: CartVariant): string {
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
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Remove ${name} from cart`}
      onClick={onRemove}
    >
      <Trash2 aria-hidden="true" className="size-5" />
    </Button>
  );
}
