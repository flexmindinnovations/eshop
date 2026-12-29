import Link from 'next/link';
import { secondaryButton } from '../ui/button-styles';
import { buildProductsHref, type ProductFilters } from './product-filters';

interface PaginationProps {
  filters: ProductFilters;
  pageCount: number;
}

export function Pagination({ filters, pageCount }: PaginationProps) {
  if (pageCount <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Pages"
      className="mt-10 flex items-center justify-center gap-4"
    >
      {filters.page > 1 && (
        <Link
          href={buildProductsHref({ ...filters, page: filters.page - 1 })}
          className={secondaryButton}
        >
          Previous<span className="sr-only"> page</span>
        </Link>
      )}
      <p className="price text-foreground-muted">
        Page {filters.page} of {pageCount}
      </p>
      {filters.page < pageCount && (
        <Link
          href={buildProductsHref({ ...filters, page: filters.page + 1 })}
          className={secondaryButton}
        >
          Next<span className="sr-only"> page</span>
        </Link>
      )}
    </nav>
  );
}
