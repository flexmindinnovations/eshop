'use client';

import { SlidersHorizontal, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import type { ProductFacets, ProductSort } from '@eshop/shared-types';
import { formatPrice } from '@eshop/utils';
import { primaryButton, secondaryButton } from '../ui/button-styles';
import { SlideOver } from '../ui/slide-over';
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
  const resultCountRef = useRef<HTMLParagraphElement>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isLoading, startTransition] = useTransition();
  // Checkboxes react at once, while the products for the new address are still loading.
  const [filters, setOptimisticFilters] = useOptimistic(loadedFilters);

  const activeFilters = getActiveFilters(filters);
  const resultText = `${total} ${total === 1 ? 'product' : 'products'}`;

  function applyFilters(changed: ProductFilters) {
    const next: ProductFilters = { ...changed, page: 1 };
    startTransition(() => {
      setOptimisticFilters(next);
      router.push(buildProductsHref(next), { scroll: false });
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
    <div className="gap-8 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside aria-label="Filters" className="hidden lg:block">
        <div className="rounded-2xl border border-border bg-surface-raised px-5 py-2">
          <FilterPanel
            filters={filters}
            facets={facets}
            onChange={applyFilters}
          />
        </div>
      </aside>

      <div>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <p
            ref={resultCountRef}
            role="status"
            tabIndex={-1}
            className="mr-auto rounded text-foreground-muted"
          >
            {isLoading ? 'Updating products…' : resultText}
          </p>
          <button
            type="button"
            className={`${secondaryButton} lg:hidden`}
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
          </button>
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only sm:not-sr-only">Sort by</span>
            <select
              className="tap-target rounded-xl border border-border-strong bg-surface-raised px-3 text-base text-foreground"
              value={filters.sort}
              onChange={(event) =>
                applyFilters({
                  ...filters,
                  sort: event.target.value as ProductSort,
                })
              }
            >
              {Object.entries(SORT_LABELS).map(([sort, label]) => (
                <option key={sort} value={sort}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {activeFilters.length > 0 && (
          <ul aria-label="Active filters" className="mb-5 flex flex-wrap gap-2">
            {activeFilters.map((active) => (
              <li key={active.label}>
                <button
                  type="button"
                  className="tap-target focus-ring inline-flex items-center gap-1.5 rounded-full bg-primary-subtle px-4 text-sm font-medium text-on-primary-subtle"
                  onClick={() => removeFilter(active.remaining)}
                >
                  <span className="sr-only">Remove filter </span>
                  {active.label}
                  <X aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                className="tap-target rounded-full px-3 text-sm font-medium text-link underline"
                onClick={clearFilters}
              >
                Clear all
              </button>
            </li>
          </ul>
        )}

        <div
          aria-busy={isLoading}
          className={`transition-opacity ${isLoading ? 'opacity-60' : ''}`}
        >
          {children}
        </div>
      </div>

      <SlideOver
        isOpen={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
        title="Filters"
        side="left"
        footer={
          <button
            type="button"
            className={`${primaryButton} w-full`}
            onClick={() => setIsPanelOpen(false)}
          >
            {isLoading ? 'Updating products…' : `Show ${resultText}`}
          </button>
        }
      >
        <FilterPanel
          filters={filters}
          facets={facets}
          onChange={applyFilters}
        />
      </SlideOver>
    </div>
  );
}
