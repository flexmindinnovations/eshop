'use client';

import { SlidersHorizontal, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  useDeferredValue,
  useId,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import type { ProductFacets, ProductSort } from '@eshop/shared-types';
import { formatPrice } from '@eshop/utils';
import { cn } from '../core/cn';
import { keepPlaceFor } from '../core/kept-places';
import { useReportPending } from '../core/pending-navigation';
import { useFitWindow } from '../core/use-fit-window';
import { useIsWideScreen } from '../core/use-is-wide-screen';
import { Button } from '../ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Sheet } from '../ui/sheet';
import { FilterPanel } from './filter-panel';
import {
  buildProductsHref,
  EMPTY_FILTERS,
  SORT_LABELS,
  toggleValue,
  type ProductFilters,
} from './product-filters';

interface ProductBrowserProps {
  filters: ProductFilters;
  facets: ProductFacets;
  total: number;
  /** The product grid, rendered on the server. */
  children: ReactNode;
}

interface ActiveFilter {
  label: string;
  /** The filters without this one. */
  remaining: ProductFilters;
}

function getActiveFilters(filters: ProductFilters): ActiveFilter[] {
  const active: ActiveFilter[] = [];

  for (const brand of filters.brands) {
    active.push({
      label: brand,
      remaining: { ...filters, brands: toggleValue(filters.brands, brand) },
    });
  }
  for (const option of filters.options) {
    active.push({
      label: option.replace(':', ': '),
      remaining: { ...filters, options: toggleValue(filters.options, option) },
    });
  }
  if (filters.minRupees !== null) {
    active.push({
      label: `From ${formatPrice(filters.minRupees * 100)}`,
      remaining: { ...filters, minRupees: null },
    });
  }
  if (filters.maxRupees !== null) {
    active.push({
      label: `Up to ${formatPrice(filters.maxRupees * 100)}`,
      remaining: { ...filters, maxRupees: null },
    });
  }
  if (filters.inStock) {
    active.push({
      label: 'In stock',
      remaining: { ...filters, inStock: false },
    });
  }

  if (filters.onSale) {
    active.push({
      label: 'On offer',
      remaining: { ...filters, onSale: false },
    });
  }

  return active;
}

/** The filters, sorting and result count around the product grid. */
export function ProductBrowser({
  filters: loadedFilters,
  facets,
  total,
  children,
}: ProductBrowserProps) {
  const router = useRouter();
  const sortLabelId = useId();
  const resultCountRef = useRef<HTMLParagraphElement>(null);
  const filtersRef = useRef<HTMLElement>(null);
  useFitWindow(filtersRef);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isLoading, startTransition] = useTransition();
  useReportPending(isLoading);
  const isWideScreen = useIsWideScreen();
  // Checkboxes react at once, while the products for the new address are still loading.
  const [filters, setOptimisticFilters] = useOptimistic(loadedFilters);

  const activeFilters = getActiveFilters(filters);
  const resultText = `${total} ${total === 1 ? 'product' : 'products'}`;

  function applyFilters(changed: ProductFilters) {
    const next: ProductFilters = { ...changed, page: 1 };
    const href = buildProductsHref(next);
    keepPlaceFor(href);
    startTransition(() => {
      setOptimisticFilters(next);
      router.push(href, { scroll: false });
    });
  }

  function removeFilter(remaining: ProductFilters) {
    applyFilters(remaining);
    // The pressed button is about to disappear, so give focus a new place.
    resultCountRef.current?.focus();
  }

  function clearFilters() {
    removeFilter({
      ...EMPTY_FILTERS,
      search: filters.search,
      category: filters.category,
      sort: filters.sort,
    });
  }

  return (
    <div className="gap-8 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start">
      {/* The height keeps the page as long as it is while the filters grow, see useFitWindow. */}
      <div className="hidden lg:block lg:min-h-[calc(100dvh-8rem)] lg:self-stretch">
        {/* Stays on screen and scrolls by itself. The padding leaves room for focus outlines. */}
        <aside
          ref={filtersRef}
          aria-label="Filters"
          className="sticky top-below-header -my-1 -ml-1 overflow-y-auto overscroll-contain py-1 pr-2 pl-1"
        >
          <h2 className="sr-only">Filters</h2>
          {/* Phones only have the drawer, so they do not work on a hidden second panel. */}
          {isWideScreen && (
            <FilterPanel
              filters={filters}
              facets={facets}
              onChange={applyFilters}
            />
          )}
        </aside>
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <p
            ref={resultCountRef}
            role="status"
            tabIndex={-1}
            className="mr-auto w-full rounded-md text-foreground-muted sm:w-auto"
          >
            {isLoading ? 'Updating products…' : resultText}
          </p>
          <Button
            variant="outline"
            className="flex-1 sm:flex-none lg:hidden"
            aria-haspopup="dialog"
            onClick={() => setIsPanelOpen(true)}
          >
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            Filters
            {activeFilters.length > 0 && (
              <span>
                ({activeFilters.length}
                <span className="sr-only"> active</span>)
              </span>
            )}
          </Button>
          <div className="flex flex-1 items-center gap-2 sm:flex-none">
            <span
              id={sortLabelId}
              className="sr-only text-sm text-foreground-muted sm:not-sr-only sm:whitespace-nowrap"
            >
              Sort by
            </span>
            <Select
              value={filters.sort}
              onValueChange={(sort) =>
                applyFilters({ ...filters, sort: sort as ProductSort })
              }
            >
              <SelectTrigger
                aria-labelledby={sortLabelId}
                className="w-full min-w-44"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SORT_LABELS).map(([sort, label]) => (
                  <SelectItem key={sort} value={sort}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {activeFilters.length > 0 && (
          <ul aria-label="Active filters" className="mb-5 flex flex-wrap gap-2">
            {activeFilters.map((active) => (
              <li key={active.label}>
                <Button
                  className="bg-primary-subtle px-4 text-sm text-on-primary-subtle not-aria-disabled:hover:bg-border"
                  onClick={() => removeFilter(active.remaining)}
                >
                  <span className="sr-only">Remove filter </span>
                  {active.label}
                  <X aria-hidden="true" className="size-4" />
                </Button>
              </li>
            ))}
            <li>
              <Button variant="link" size="text" onClick={clearFilters}>
                Clear all
              </Button>
            </li>
          </ul>
        )}

        <div
          aria-busy={isLoading}
          // The short wait keeps the products from flickering when the answer is quick.
          className={cn(
            'transition-opacity duration-base',
            isLoading && 'opacity-60 delay-150',
          )}
        >
          {children}
        </div>
      </div>

      <Sheet
        isOpen={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
        title="Filters"
        side="left"
        footer={
          <Button className="w-full" onClick={() => setIsPanelOpen(false)}>
            {isLoading ? 'Updating products…' : `Show ${resultText}`}
          </Button>
        }
      >
        <AfterFirstPaint>
          <FilterPanel
            filters={filters}
            facets={facets}
            onChange={applyFilters}
          />
        </AfterFirstPaint>
      </Sheet>
    </div>
  );
}

/**
 * Lets the drawer start to slide at once. The many controls inside follow a moment
 * later, while the drawer is still coming in.
 */
function AfterFirstPaint({ children }: { children: ReactNode }) {
  const isReady = useDeferredValue(true, false);
  return isReady ? children : null;
}
