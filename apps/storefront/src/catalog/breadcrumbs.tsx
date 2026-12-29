import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { CategorySummary } from '@eshop/shared-types';
import { buildProductsHref } from './product-filters';

export interface Breadcrumb {
  label: string;
  href: string;
}

/** Links from "Home" down to the category. */
export function getCategoryTrail(
  categories: CategorySummary[],
  categorySlug: string | null,
): Breadcrumb[] {
  const trail: Breadcrumb[] = [];
  let slug = categorySlug;

  // The length check stops a loop in the data from running forever.
  while (slug !== null && trail.length < categories.length) {
    const currentSlug: string = slug;
    const category = categories.find((item) => item.slug === currentSlug);
    if (category === undefined) {
      break;
    }
    trail.unshift({
      label: category.name,
      href: buildProductsHref({ category: category.slug }),
    });
    slug = category.parent_slug;
  }

  return [
    { label: 'Home', href: '/' },
    { label: 'All products', href: '/products' },
    ...trail,
  ];
}

/** The last entry is the current page. */
export function Breadcrumbs({ trail }: { trail: Breadcrumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-1 text-sm text-foreground-muted">
        {trail.map((breadcrumb, index) => {
          const isCurrent = index === trail.length - 1;
          return (
            <li key={breadcrumb.href} className="flex items-center gap-1">
              {index > 0 && (
                <ChevronRight aria-hidden="true" className="size-4" />
              )}
              <Link
                href={breadcrumb.href}
                aria-current={isCurrent ? 'page' : undefined}
                className="tap-target inline-flex items-center rounded-md hover:text-link hover:underline aria-[current=page]:text-foreground"
              >
                {breadcrumb.label}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
