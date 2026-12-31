import { LoadingArea, Skeleton } from '../ui/skeleton';

const ORDER_COUNT = 3;

/** The orders in the account before they are there. */
export function OrderHistorySkeleton() {
  return (
    <LoadingArea
      label="Loading your orders"
      className="divide-y divide-border border-y border-border"
    >
      {Array.from({ length: ORDER_COUNT }, (_, index) => (
        <div key={index} className="space-y-3 py-4">
          <div className="flex justify-between gap-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-16" />
          </div>
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3.5 w-3/5" />
        </div>
      ))}
    </LoadingArea>
  );
}

/** The whole account page while the sign-in is being checked. */
export function AccountSkeleton() {
  return (
    <div className="grid grid-cols-1 items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div>
        <h2 className="mb-2 text-xl">Your orders</h2>
        <OrderHistorySkeleton />
      </div>
      <LoadingArea label="Loading your details" className="space-y-3">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </LoadingArea>
    </div>
  );
}
