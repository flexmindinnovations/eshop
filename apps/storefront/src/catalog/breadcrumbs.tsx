import type { CategorySummary } from '@eshop/shared-types';
import { cn } from '../core/cn';
import { Link } from '../ui/link';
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

/** Longer trails wrap on a phone, so there the current page is left to the heading. */
const PHONE_TRAIL_LENGTH = 4;

/** The last entry is the current page. */
export function Breadcrumbs({ trail }: { trail: Breadcrumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="-ml-2 flex flex-wrap items-center text-sm text-foreground-muted">
        {trail.map((breadcrumb, index) => {
          const isCurrent = index === trail.length - 1;
          return (
            <li
              key={breadcrumb.href}
              className={cn(
                'flex items-center',
                index >= PHONE_TRAIL_LENGTH && 'max-md:hidden',
              )}
            >
              {index > 0 && <span aria-hidden="true">/</span>}
              <Link
                href={breadcrumb.href}
                aria-current={isCurrent ? 'page' : undefined}
                className="inline-flex min-h-control items-center rounded-md px-2 transition-colors hover:text-foreground aria-[current=page]:text-foreground"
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
