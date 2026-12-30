import type { Metadata } from 'next';
import { CartView } from '../../cart/cart-view';
import { RecentlyViewed } from '../../saved/recently-viewed';

export const metadata: Metadata = { title: 'Your cart' };

export default function CartPage() {
  return (
    <div className="page-width space-y-section pt-10 pb-section">
      <CartView />
      <RecentlyViewed />
    </div>
  );
}
