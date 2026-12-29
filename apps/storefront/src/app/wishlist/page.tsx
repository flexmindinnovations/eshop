import type { Metadata } from 'next';
import { WishlistView } from '../../saved/wishlist-view';

export const metadata: Metadata = { title: 'Your wishlist' };

export default function WishlistPage() {
  return (
    <div className="page-width py-6">
      <h1 className="mb-4 text-3xl">Your wishlist</h1>
      {/* The product cards below use h3 headings. */}
      <h2 className="sr-only">Saved products</h2>
      <WishlistView />
    </div>
  );
}
