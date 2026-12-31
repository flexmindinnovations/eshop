import type { Metadata } from 'next';
import { Breadcrumbs } from '../../catalog/breadcrumbs';
import { WishlistView } from '../../saved/wishlist-view';
import { PageTransition } from '../../ui/page-transition';

export const metadata: Metadata = { title: 'Your wishlist' };

export default function WishlistPage() {
  return (
    <PageTransition>
      <div className="page-width pt-2 pb-section">
        <Breadcrumbs
          trail={[
            { label: 'Home', href: '/' },
            { label: 'Your wishlist', href: '/wishlist' },
          ]}
        />
        <h1 className="mt-1 mb-4 text-4xl">Your wishlist</h1>
        {/* The product cards below use h3 headings. */}
        <h2 className="sr-only">Saved products</h2>
        <WishlistView />
      </div>
    </PageTransition>
  );
}
