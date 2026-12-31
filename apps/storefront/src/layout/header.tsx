import { Heart } from 'lucide-react';
import { Suspense } from 'react';
import { CartButton } from '../cart/cart-button';
import { cn } from '../core/cn';
import { DeliveryLocation } from '../delivery/delivery-location';
import { FestivalStripe } from '../festivals/festival-stripe';
import type { FestivalTheme } from '../festivals/festivals';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { LoadingArea, Skeleton } from '../ui/skeleton';
import type { Department } from './department';
import { DepartmentMenu } from './department-menu';
import { MobileMenu } from './mobile-menu';
import { SearchBox } from './search-box';

interface HeaderProps {
  /** Still loading when the header shows. Empty when the API could not be reached. */
  departments: Promise<Department[]>;
  festival: FestivalTheme | null;
}

/** One quiet row. On phones the search box gets a row of its own. */
export function Header({ departments, festival }: HeaderProps) {
  return (
    // On a festival the header takes its deep colour, with light text from the dark theme.
    <header
      data-theme={festival === null ? undefined : 'dark'}
      className={cn(
        '[view-transition-name:site-header] glass-strong sticky top-0 z-40 border-x-0! border-t-0! border-b-border shadow-none',
        // A line would cut the header off from the banner below it.
        festival !== null && 'border-b-0!',
      )}
    >
      {festival !== null && <FestivalStripe festival={festival} />}
      <div className="page-width flex flex-wrap items-center gap-x-2 py-2 md:flex-nowrap lg:gap-x-5">
        <div className="-ml-3 lg:hidden">
          <MobileMenu departments={departments} />
        </div>
        <Link
          href="/"
          className="tap-target inline-flex items-center rounded-md font-heading text-2xl font-bold tracking-tighter"
        >
          eShop<span className="sr-only"> home</span>
        </Link>
        <div className="hidden lg:block">
          <Suspense fallback={<DepartmentMenuSkeleton />}>
            <LoadedDepartmentMenu departments={departments} />
          </Suspense>
        </div>
        <div className="order-last mt-1 w-full min-w-0 md:order-none md:mt-0 md:ml-auto md:max-w-2xl md:flex-1">
          <SearchBox departments={departments} />
        </div>
        <div className="-mr-3 ml-auto flex items-center md:ml-0">
          <div className="hidden sm:block lg:hidden xl:block">
            <DeliveryLocation />
          </div>
          <Button asChild variant="ghost" size="icon">
            <Link href="/wishlist" aria-label="Wishlist">
              <Heart aria-hidden="true" className="size-5" />
            </Link>
          </Button>
          <CartButton />
        </div>
      </div>
    </header>
  );
}

async function LoadedDepartmentMenu({
  departments,
}: {
  departments: Promise<Department[]>;
}) {
  const loaded = await departments;
  if (loaded.length === 0) {
    return null;
  }
  return <DepartmentMenu departments={loaded} />;
}

function DepartmentMenuSkeleton() {
  return (
    <LoadingArea
      label="Loading departments"
      className="flex h-control items-center gap-6 px-3"
    >
      <Skeleton className="h-3.5 w-16 bg-border" />
      <Skeleton className="h-3.5 w-16 bg-border" />
      <Skeleton className="h-3.5 w-12 bg-border" />
      <Skeleton className="h-3.5 w-20 bg-border" />
    </LoadingArea>
  );
}
