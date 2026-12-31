import { Heart } from 'lucide-react';
import { Suspense } from 'react';
import { AccountMenu } from '../auth/account-menu';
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
import { DepartmentRow } from './department-row';
import { HEADER_ID, HeaderLayers } from './header-layers';
import { MobileMenu } from './mobile-menu';
import { SearchBox } from './search-box';

interface HeaderProps {
  /** Still loading when the header shows. Empty when the API could not be reached. */
  departments: Promise<Department[]>;
  festival: FestivalTheme | null;
}

/**
 * The search box and the shopper's own things, with the departments in a second row.
 *
 * To hide the second row, the whole header moves up by the height of that row, and the first
 * row moves down by as much, so it seems to stand still.
 */
export function Header({ departments, festival }: HeaderProps) {
  return (
    // On a festival the header takes its deep colour, with light text from the dark theme.
    // On the home page it takes the colour of the current slide: home/header-colour.tsx.
    <header
      id={HEADER_ID}
      data-theme={festival === null ? undefined : 'dark'}
      className={cn(
        '[view-transition-name:site-header] glass-strong group/header sticky top-0 z-40 border-x-0! border-t-0! border-b-border shadow-none',
        '[--department-row:calc(var(--es-target-min)+0.5rem)]',
        'transition-transform duration-250 ease-out lg:has-data-[department-row=hidden]:-translate-y-(--department-row)',
        // A line would cut the header off from the banner below it.
        festival !== null && 'border-b-0!',
      )}
    >
      <HeaderLayers />
      <div className="relative z-10 transition-transform duration-250 ease-out lg:group-has-data-[department-row=hidden]/header:translate-y-(--department-row)">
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
          {/* On phones it gets a row of its own. */}
          <div className="order-last mt-1 w-full min-w-0 md:order-none md:mt-0 md:flex-1">
            <SearchBox departments={departments} />
          </div>
          <div className="-mr-3 ml-auto flex items-center md:ml-0">
            <div className="hidden sm:block">
              <DeliveryLocation />
            </div>
            <AccountMenu />
            <Button asChild variant="ghost" size="icon">
              <Link href="/wishlist" aria-label="Wishlist">
                <Heart aria-hidden="true" className="size-5" />
              </Link>
            </Button>
            <CartButton />
          </div>
        </div>
      </div>
      <DepartmentRow>
        <Suspense fallback={<DepartmentMenuSkeleton />}>
          <LoadedDepartmentMenu departments={departments} />
        </Suspense>
      </DepartmentRow>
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
  return (
    <div className="page-width flex h-full items-center">
      {/* The text of the first link lines up with the logo. */}
      <div className="-ml-3">
        <DepartmentMenu departments={loaded} />
      </div>
    </div>
  );
}

function DepartmentMenuSkeleton() {
  return (
    <div className="page-width flex h-full items-center">
      <LoadingArea
        label="Loading departments"
        className="flex items-center gap-6"
      >
        <Skeleton className="h-3.5 w-16 bg-border" />
        <Skeleton className="h-3.5 w-16 bg-border" />
        <Skeleton className="h-3.5 w-12 bg-border" />
        <Skeleton className="h-3.5 w-20 bg-border" />
      </LoadingArea>
    </div>
  );
}
