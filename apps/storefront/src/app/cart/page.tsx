import type { Metadata } from 'next';
import { CartView } from '../../cart/cart-view';
import { RecentlyViewed } from '../../saved/recently-viewed';

export const metadata: Metadata = { title: 'Your cart' };

export default function CartPage() {
  return (
    <div className="page-width space-y-4 py-6">
      <CartView />
      <RecentlyViewed />
    </div>
  );
}
