import type { Metadata } from 'next';
import { CartView } from '../../cart/cart-view';
import { Breadcrumbs } from '../../catalog/breadcrumbs';
import { RecentlyViewed } from '../../saved/recently-viewed';
import { PageTransition } from '../../ui/page-transition';

export const metadata: Metadata = { title: 'Your cart' };

export default function CartPage() {
  return (
    <PageTransition>
      <div className="page-width space-y-section pt-2 pb-section">
        <div>
          <Breadcrumbs
            trail={[
              { label: 'Home', href: '/' },
              { label: 'Your cart', href: '/cart' },
            ]}
          />
          <CartView />
        </div>
        <RecentlyViewed />
      </div>
    </PageTransition>
  );
}
