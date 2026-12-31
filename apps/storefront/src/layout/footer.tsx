import { Suspense } from 'react';
import { AccountLink } from '../auth/account-link';
import { buildProductsHref } from '../catalog/product-filters';
import { cn } from '../core/cn';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { Skeleton } from '../ui/skeleton';
import type { Department } from './department';

// 44px tall for fingers, and closer together where there is a mouse.
const linkClass =
  'inline-flex min-h-11 min-w-11 items-center rounded-md underline-offset-4 hover:underline pointer-fine:min-h-7';
const quietLinkClass = cn(
  linkClass,
  'text-foreground-muted transition-colors hover:text-foreground',
);
const headingClass = 'font-sans text-base font-medium';

const SHOPPING_LINKS = [
  { label: 'Cart', href: '/cart' },
  { label: 'Wishlist', href: '/wishlist' },
  { label: 'Offers', href: buildProductsHref({ onSale: true }) },
];

export function Footer({
  departments,
}: {
  departments: Promise<Department[]>;
}) {
  return (
    // The dark theme gives everything inside its light text and focus rings.
    <footer
      data-theme="dark"
      className="mt-auto bg-surface-sunken text-foreground"
    >
      <div className="page-width grid gap-x-12 gap-y-6 pt-8 pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.5fr)]">
        <div>
          <p className="font-heading text-2xl font-bold tracking-tighter">
            eShop
          </p>
          <p className="mt-1 max-w-xs text-foreground-muted">
            Clothing, footwear, home and electronics.
          </p>
          <Button asChild className="mt-3">
            <Link href="/products">Shop all products</Link>
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-5">
          <Suspense fallback={<FooterDepartmentsSkeleton />}>
            <FooterDepartments departments={departments} />
          </Suspense>
          {/* On phones this fifth group takes a whole row, with its links side by side. */}
          <nav
            aria-labelledby="footer-shopping"
            className="col-span-2 md:col-span-1"
          >
            <h2
              id="footer-shopping"
              className={cn(
                headingClass,
                'flex min-h-11 items-center pointer-fine:min-h-7',
              )}
            >
              Your shopping
            </h2>
            <ul className="flex flex-wrap gap-x-6 md:block">
              {SHOPPING_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={quietLinkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <AccountLink className={quietLinkClass}>Account</AccountLink>
              </li>
            </ul>
          </nav>
        </div>
      </div>
      <div className="page-width">
        <p className="border-t border-border py-3 text-xs text-foreground-muted">
          All prices are in Indian rupees and include GST.
        </p>
      </div>
    </footer>
  );
}

async function FooterDepartments({
  departments,
}: {
  departments: Promise<Department[]>;
}) {
  const loaded = await departments;
  return (
    <>
      {loaded.map(({ category, subcategories }) => (
        <nav key={category.slug} aria-labelledby={`footer-${category.slug}`}>
          <h2 id={`footer-${category.slug}`} className={headingClass}>
            <Link
              href={buildProductsHref({ category: category.slug })}
              className={linkClass}
            >
              {category.name}
            </Link>
          </h2>
          <ul>
            {subcategories.map((subcategory) => (
              <li key={subcategory.slug}>
                <Link
                  href={buildProductsHref({ category: subcategory.slug })}
                  className={quietLinkClass}
                >
                  {subcategory.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </>
  );
}

const DEPARTMENT_COUNT = 4;

function FooterDepartmentsSkeleton() {
  return Array.from({ length: DEPARTMENT_COUNT }, (_, index) => (
    <div
      key={index}
      aria-hidden="true"
      className="min-h-33 animate-pulse space-y-4 pt-3 pointer-fine:min-h-21 pointer-fine:pt-1.5"
    >
      <Skeleton className="h-4 w-20 bg-border" />
      <Skeleton className="h-3.5 w-28 bg-border" />
      <Skeleton className="h-3.5 w-24 bg-border" />
    </div>
  ));
}
