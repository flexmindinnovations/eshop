'use client';

import { Menu } from 'lucide-react';
import { Suspense, use, useState } from 'react';
import { AccountLink } from '../auth/account-link';
import { buildProductsHref } from '../catalog/product-filters';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../ui/accordion';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { Sheet } from '../ui/sheet';
import { LoadingArea, Skeleton } from '../ui/skeleton';
import type { Department } from './department';

const linkClass =
  'flex min-h-control items-center rounded-md px-3 transition-colors hover:bg-surface-sunken';

/** The departments on small screens, in a drawer from the left. */
export function MobileMenu({
  departments,
}: {
  departments: Promise<Department[]>;
}) {
  const [isOpen, setIsOpen] = useState(false);

  function close() {
    setIsOpen(false);
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <Menu aria-hidden="true" className="size-6" />
      </Button>
      <Sheet isOpen={isOpen} onClose={close} title="Menu" side="left">
        <nav aria-label="Departments">
          <Suspense fallback={<DepartmentListSkeleton />}>
            <DepartmentList departments={departments} onNavigate={close} />
          </Suspense>
          <ul className="mt-2 border-t border-border pt-2 font-semibold [&_a]:px-0">
            <li>
              <Link
                href={buildProductsHref({ onSale: true })}
                className={linkClass}
                onClick={close}
              >
                Offers
              </Link>
            </li>
            <li>
              <Link href="/products" className={linkClass} onClick={close}>
                All products
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className={linkClass} onClick={close}>
                Your wishlist
              </Link>
            </li>
            <li>
              <AccountLink className={linkClass} onClick={close}>
                Your account
              </AccountLink>
            </li>
          </ul>
        </nav>
      </Sheet>
    </>
  );
}

function DepartmentList({
  departments,
  onNavigate,
}: {
  departments: Promise<Department[]>;
  onNavigate: () => void;
}) {
  return (
    <Accordion type="multiple">
      {use(departments).map(({ category, subcategories }) => (
        <AccordionItem key={category.slug} value={category.slug}>
          <AccordionTrigger>{category.name}</AccordionTrigger>
          <AccordionContent>
            <ul>
              <li>
                <Link
                  href={buildProductsHref({ category: category.slug })}
                  className={linkClass}
                  onClick={onNavigate}
                >
                  All {category.name.toLowerCase()}
                </Link>
              </li>
              {subcategories.map((subcategory) => (
                <li key={subcategory.slug}>
                  <Link
                    href={buildProductsHref({
                      category: subcategory.slug,
                    })}
                    className={linkClass}
                    onClick={onNavigate}
                  >
                    {subcategory.name}
                  </Link>
                </li>
              ))}
            </ul>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

function DepartmentListSkeleton() {
  return (
    <LoadingArea label="Loading departments" className="space-y-6 py-3">
      <Skeleton className="h-5 w-28" />
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-5 w-20" />
      <Skeleton className="h-5 w-32" />
    </LoadingArea>
  );
}
