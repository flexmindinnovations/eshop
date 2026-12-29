import { ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';

export function EmptyCart({ onBrowse }: { onBrowse?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <ShoppingCart aria-hidden="true" className="size-12" strokeWidth={1.25} />
      <p>Your cart is empty.</p>
      <Button asChild>
        <Link href="/products" onClick={onBrowse}>
          Browse products
        </Link>
      </Button>
    </div>
  );
}

export function CartLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <Alert role="alert" variant="danger" className="my-3 p-4">
      <p>We could not load the latest prices and stock.</p>
      <Button variant="outline" className="mt-3" onClick={onRetry}>
        Try again
      </Button>
    </Alert>
  );
}

/** Replace with a link to /checkout when that page exists. */
export function CheckoutButton() {
  return (
    <Button size="large" className="w-full" aria-disabled="true">
      Checkout is coming soon
    </Button>
  );
}
