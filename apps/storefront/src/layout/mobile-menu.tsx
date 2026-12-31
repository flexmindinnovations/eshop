'use client';

import { Menu } from 'lucide-react';
import { useState } from 'react';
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
import type { Department } from './department';

const linkClass =
  'flex min-h-control items-center rounded-md px-3 transition-colors hover:bg-surface-sunken';

/** The departments on small screens, in a drawer from the left. */
export function MobileMenu({ departments }: { departments: Department[] }) {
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
          <Accordion type="multiple">
            {departments.map(({ category, subcategories }) => (
              <AccordionItem key={category.slug} value={category.slug}>
                <AccordionTrigger>{category.name}</AccordionTrigger>
                <AccordionContent>
                  <ul>
                    <li>
                      <Link
                        href={buildProductsHref({ category: category.slug })}
                        className={linkClass}
                        onClick={close}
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
                          onClick={close}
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
              <Link href="/account" className={linkClass} onClick={close}>
                Your account
              </Link>
            </li>
          </ul>
        </nav>
      </Sheet>
    </>
  );
}
