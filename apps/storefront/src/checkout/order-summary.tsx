import { Lock } from 'lucide-react';
import { formatPrice } from '@eshop/utils';
import { CartLoadError } from '../cart/cart-messages';
import { getCartTotals, type CartRow } from '../cart/cart-rows';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Link } from '../ui/link';
import { PriceSkeleton } from '../ui/skeleton';
import { OrderedLinesSkeleton } from './checkout-skeletons';
import type { OrderedLine } from './checkout-attempt';
import { OrderedLines } from './ordered-lines';

interface OrderSummaryProps {
  rows: CartRow[];
  /** The rows that can be ordered. */
  lines: OrderedLine[];
  /** Null until the pincode is known. */
  shippingPaise: number | null;
  hasFailed: boolean;
  isLoading: boolean;
  isPaying: boolean;
  onRetry: () => void;
}

/** What is being bought, what it costs, and the button that starts the payment. */
export function OrderSummary({
  rows,
  lines,
  shippingPaise,
  hasFailed,
  isLoading,
  isPaying,
  onRetry,
}: OrderSummaryProps) {
  const totals = getCartTotals(rows);
  const savings = totals.fullPricePaise - totals.subtotalPaise;
  const totalPaise = totals.subtotalPaise + (shippingPaise ?? 0);
  const leftOut = rows.length - lines.length;
  const wasLowered = rows.some(
    (row) => row.status === 'ready' && row.wasLowered,
  );
  const canPay = !isLoading && !isPaying && lines.length > 0;

  return (
    <Card className="lg:sticky lg:top-below-header">
      <div className="flex items-center justify-between">
        <h2 className="text-xl">Your order</h2>
        <Button asChild variant="link" size="text" className="-mr-2">
          <Link href="/cart">Edit cart</Link>
        </Button>
      </div>

      {hasFailed && <CartLoadError onRetry={onRetry} />}
      {isLoading && !hasFailed && <OrderedLinesSkeleton />}
      <OrderedLines lines={lines} />
      {!isLoading && leftOut > 0 && (
        <Alert className="my-2">
          {leftOut === 1
            ? '1 item in your cart is sold out and is not part of this order.'
            : `${leftOut} items in your cart are sold out and are not part of this order.`}
        </Alert>
      )}
      {!isLoading && wasLowered && (
        <Alert className="my-2">
          We lowered a quantity, because there is less in stock now.
        </Alert>
      )}

      <dl className="price mt-1 space-y-2 border-t border-border pt-3">
        <div className="flex justify-between">
          <dt>Price</dt>
          <dd>
            {isLoading ? (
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
        <div className="flex justify-between gap-4">
          <dt>Delivery</dt>
          <dd>{describeShipping(shippingPaise)}</dd>
        </div>
        <div className="flex justify-between border-t border-border pt-3 text-lg font-semibold">
          <dt>Total</dt>
          <dd>
            {isLoading ? (
              <PriceSkeleton hasFailed={hasFailed} />
            ) : (
              formatPrice(totalPaise)
            )}
          </dd>
        </div>
      </dl>
      <p className="mt-1 mb-4 text-sm text-foreground-muted">Includes GST</p>

      <Button
        type="submit"
        size="large"
        className="price w-full"
        aria-disabled={!canPay}
      >
        <Lock aria-hidden="true" className="size-4" />
        {isPaying
          ? 'Waiting for your payment…'
          : `Pay ${formatPrice(totalPaise)}`}
      </Button>
      <p className="mt-3 text-center text-sm text-foreground-muted">
        Pay with UPI, card, net banking or a wallet. Razorpay handles the
        payment, and we never see your card details.
      </p>
    </Card>
  );
}

function describeShipping(shippingPaise: number | null): string {
  if (shippingPaise === null) {
    return 'Enter your pincode';
  }
  return shippingPaise === 0 ? 'Free' : formatPrice(shippingPaise);
}
