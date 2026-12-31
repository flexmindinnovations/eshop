import type { Metadata } from 'next';
import { Button } from '../ui/button';
import { PageTransition } from '../ui/page-transition';
import { Link } from '../ui/link';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFoundPage() {
  return (
    <PageTransition>
      <div className="page-width py-section text-center">
        <h1 className="text-4xl">We could not find that page</h1>
        <p className="mt-3 text-foreground-muted">
          The product may no longer be sold, or the address may be wrong.
        </p>
        <Button asChild className="mt-6">
          <Link href="/products">See all products</Link>
        </Button>
      </div>
    </PageTransition>
  );
}
