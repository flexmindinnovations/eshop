import { LoadingArea, Skeleton } from '../ui/skeleton';
import { PRODUCT_GRID_CLASS, SHELF_SLIDE_CLASS } from './product-layout';
import { cn } from '../core/cn';

/** The grey shape of one product card, with the same height as a loaded one. */
export function ProductCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-square w-full rounded-xl" />
      <div className="pt-2">
        <Skeleton className="my-0.5 h-3 w-1/3" />
        <Skeleton className="my-1 h-3.5 w-4/5" />
        <Skeleton className="mt-2 h-5 w-1/2" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  return (
    <div className={cn(PRODUCT_GRID_CLASS, className)}>
      {Array.from({ length: count }, (_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

// Fills the widest row. The rest is cut off, as in the real row.
const SHELF_CARD_COUNT = 6;

/** A row of products on its way. The title is known, so it shows at once. */
export function ProductShelfSkeleton({ title }: { title: string }) {
  return (
    <div>
      <h2 className="mb-3 flex min-h-11 items-end text-3xl">{title}</h2>
      <LoadingArea label={`Loading ${title.toLowerCase()}`}>
        {/* The padding is one more line of text, because some names or prices take two. */}
        <div className="-ml-2 flex overflow-hidden pb-5 sm:-ml-4">
          {Array.from({ length: SHELF_CARD_COUNT }, (_, index) => (
            <div
              key={index}
              className={cn(
                'min-w-0 shrink-0 grow-0 pl-2 sm:pl-4',
                SHELF_SLIDE_CLASS,
              )}
            >
              <ProductCardSkeleton />
            </div>
          ))}
        </div>
      </LoadingArea>
    </div>
  );
}

const FILTER_COUNT = 6;
const LIST_CARD_COUNT = 10;

/** The product list before its filters and products are there. Tall enough to keep the footer off the screen. */
export function ProductListSkeleton() {
  return (
    <LoadingArea
      label="Loading products"
      className="page-width min-h-dvh pt-2 pb-section"
    >
      <BreadcrumbsSkeleton />
      <Skeleton className="mt-2 mb-9 h-8 w-56" />
      <div className="gap-8 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start">
        <div className="hidden space-y-6 lg:block">
          {Array.from({ length: FILTER_COUNT }, (_, index) => (
            <div key={index} className="space-y-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-36" />
            </div>
          ))}
        </div>
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <Skeleton className="mr-auto h-5 w-24 max-sm:mr-[60%]" />
            <Skeleton className="h-control flex-1 rounded-full sm:max-w-28 lg:hidden" />
            <Skeleton className="h-control flex-1 rounded-full sm:max-w-44" />
          </div>
          <ProductGridSkeleton count={LIST_CARD_COUNT} />
        </div>
      </div>
    </LoadingArea>
  );
}

export function BreadcrumbsSkeleton() {
  return (
    <div className="flex min-h-control items-center">
      <Skeleton className="h-3.5 w-48" />
    </div>
  );
}
