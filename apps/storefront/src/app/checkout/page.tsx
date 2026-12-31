import type { Metadata } from 'next';
import { Breadcrumbs } from '../../catalog/breadcrumbs';
import { CheckoutView } from '../../checkout/checkout-view';

export const metadata: Metadata = { title: 'Checkout' };

export default function CheckoutPage() {
  return (
    <div className="page-width pt-2 pb-section">
      <Breadcrumbs
        trail={[
          { label: 'Home', href: '/' },
          { label: 'Your cart', href: '/cart' },
          { label: 'Checkout', href: '/checkout' },
        ]}
      />
      <h1 className="mt-1 mb-4 text-4xl">Checkout</h1>
      <CheckoutView />
    </div>
  );
}
