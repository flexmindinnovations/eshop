import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { buildProductsHref, type ProductFilters } from './product-filters';

interface PaginationProps {
  filters: ProductFilters;
  pageCount: number;
}

/** The first and last page, and the pages around the current one. */
export function getVisiblePages(
  currentPage: number,
  pageCount: number,
): number[] {
  const pages: number[] = [];
  for (let page = 1; page <= pageCount; page += 1) {
    const isEdge = page === 1 || page === pageCount;
    if (isEdge || Math.abs(page - currentPage) <= 1) {
      pages.push(page);
    }
  }
  return pages;
}

export function Pagination({ filters, pageCount }: PaginationProps) {
  if (pageCount <= 1) {
    return null;
  }
  const pages = getVisiblePages(filters.page, pageCount);

  return (
    <nav aria-label="Pages" className="mt-6">
      <ul className="flex flex-wrap items-center justify-center gap-1">
        {filters.page > 1 && (
          <li>
            <Button asChild variant="ghost" size="icon">
              <Link
                href={buildProductsHref({ ...filters, page: filters.page - 1 })}
                aria-label="Previous page"
              >
                <ChevronLeft aria-hidden="true" className="size-5" />
              </Link>
            </Button>
          </li>
        )}
        {pages.map((page, index) => {
          const isCurrent = page === filters.page;
          const hasGap = index > 0 && page - pages[index - 1] > 1;
          return (
            <li key={page} className="flex items-center gap-1">
              {hasGap && <span className="px-1 text-foreground-muted">…</span>}
              <Button
                asChild
                variant={isCurrent ? 'primary' : 'ghost'}
                size="icon"
              >
                <Link
                  href={buildProductsHref({ ...filters, page })}
                  aria-label={`Page ${page}`}
                  aria-current={isCurrent ? 'page' : undefined}
                >
                  {page}
                </Link>
              </Button>
            </li>
          );
        })}
        {filters.page < pageCount && (
          <li>
            <Button asChild variant="ghost" size="icon">
              <Link
                href={buildProductsHref({ ...filters, page: filters.page + 1 })}
                aria-label="Next page"
              >
                <ChevronRight aria-hidden="true" className="size-5" />
              </Link>
            </Button>
          </li>
        )}
      </ul>
    </nav>
  );
}
