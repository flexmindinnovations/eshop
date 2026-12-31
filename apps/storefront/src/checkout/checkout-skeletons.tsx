import { LoadingArea, Skeleton } from '../ui/skeleton';

/** The checkout form and its order summary, while the shopper's details are loading. */
export function CheckoutSkeleton() {
  return (
    <LoadingArea
      label="Preparing your checkout"
      className="grid grid-cols-1 items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_24rem]"
    >
      <div className="space-y-7">
        <FieldsSkeleton count={2} />
        <FieldsSkeleton count={5} />
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </LoadingArea>
  );
}

function FieldsSkeleton({ count }: { count: number }) {
  return (
    <div className="space-y-4">
      <Skeleton className="h-5 w-32" />
      {Array.from({ length: count }, (_, index) => (
        <div key={index}>
          <Skeleton className="mb-2 h-3.5 w-24" />
          <Skeleton className="h-control" />
        </div>
      ))}
    </div>
  );
}

/** The items in the order summary. Darker, because the summary itself is grey. */
export function OrderedLinesSkeleton() {
  return (
    <LoadingArea label="Loading your items" className="flex gap-3 py-3">
      <Skeleton className="size-14 shrink-0 rounded-lg bg-border" />
      <div className="flex-1 space-y-3 pt-1">
        <Skeleton className="h-3.5 w-4/5 bg-border" />
        <Skeleton className="h-3.5 w-2/5 bg-border" />
      </div>
    </LoadingArea>
  );
}

/** The page after paying, before the API has said how the order stands. */
export function OrderStatusSkeleton() {
  return (
    <LoadingArea
      label="Loading your order"
      className="flex min-h-96 flex-col items-center gap-4 py-6"
    >
      <Skeleton className="size-12 rounded-full" />
      <Skeleton className="h-8 w-72 max-w-full" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <Skeleton className="h-4 w-64 max-w-full" />
    </LoadingArea>
  );
}
