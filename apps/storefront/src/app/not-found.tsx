import type { Metadata } from 'next';
import Link from 'next/link';
import { primaryButton } from '../ui/button-styles';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-7xl px-gutter py-section text-center">
      <h1 className="text-4xl">We could not find that page</h1>
      <p className="mt-3 text-foreground-muted">
        The product may no longer be sold, or the address may be wrong.
      </p>
      <Link href="/products" className={`${primaryButton} mt-6`}>
        See all products
      </Link>
    </div>
  );
}
