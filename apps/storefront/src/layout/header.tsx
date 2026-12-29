import { Heart } from 'lucide-react';
import Link from 'next/link';
import { CartButton } from '../cart/cart-button';
import { DeliveryLocation } from '../delivery/delivery-location';
import { Button } from '../ui/button';
import type { Department } from './department';
import { DepartmentMenu } from './department-menu';
import { MobileMenu } from './mobile-menu';
import { SearchBox } from './search-box';

interface HeaderProps {
  /** Empty when the API could not be reached. */
  departments: Department[];
}

export function Header({ departments }: HeaderProps) {
  return (
    <header className="glass-strong sticky top-0 z-40 border-x-0 border-t-0 border-b-border">
      <div className="page-width">
        <div className="flex flex-wrap items-center gap-x-2 py-2 md:flex-nowrap lg:gap-x-5">
          <div className="-ml-2 lg:hidden">
            <MobileMenu departments={departments} />
          </div>
          <Link
            href="/"
            className="tap-target inline-flex items-center rounded-md font-heading text-2xl font-extrabold tracking-tight text-link"
          >
            eShop<span className="sr-only"> home</span>
          </Link>
          <div className="hidden lg:block">
            <DeliveryLocation />
          </div>
          {/* A row of its own on phones. */}
          <div className="order-last mt-1 w-full md:order-none md:mt-0 md:flex-1">
            <SearchBox departments={departments} />
          </div>
          <div className="ml-auto flex items-center md:ml-0">
            <Button asChild variant="ghost" className="px-2 sm:px-3">
              <Link href="/wishlist">
                <Heart aria-hidden="true" className="size-6" />
                <span className="sr-only xl:not-sr-only">Wishlist</span>
              </Link>
            </Button>
            <CartButton />
          </div>
        </div>
        {departments.length > 0 && (
          <div className="hidden border-t border-border lg:block">
            <DepartmentMenu departments={departments} />
          </div>
        )}
      </div>
    </header>
  );
}
