'use client';

import { ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { NavigationMenu } from 'radix-ui';
import { CategoryVisual } from '../catalog/category-visual';
import { buildProductsHref } from '../catalog/product-filters';
import { cn } from '../core/cn';
import type { Department } from './department';

const itemClass =
  'flex h-11 items-center gap-1 rounded-md px-3 text-sm font-medium transition-colors hover:text-link hover:underline';

/** The row of departments under the header, with a panel of subcategories for each. */
export function DepartmentMenu({ departments }: { departments: Department[] }) {
  const isProductList = usePathname() === '/products';
  const searchParams = useSearchParams();
  const currentCategory = isProductList ? searchParams.get('category') : null;
  const isOffers = isProductList && searchParams.get('on_sale') === '1';

  return (
    <NavigationMenu.Root aria-label="Departments" delayDuration={100}>
      <NavigationMenu.List className="-ml-3 flex">
        {departments.map(({ category, subcategories }) => {
          const isCurrent =
            category.slug === currentCategory ||
            subcategories.some((item) => item.slug === currentCategory);

          return (
            <NavigationMenu.Item key={category.slug} className="relative">
              <NavigationMenu.Trigger
                className={cn(
                  itemClass,
                  'group cursor-pointer',
                  isCurrent && 'font-bold text-link',
                )}
              >
                {category.name}
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 transition-transform group-data-[state=open]:rotate-180"
                />
              </NavigationMenu.Trigger>
              <NavigationMenu.Content className="popover-motion absolute top-full left-0 z-50 w-80 rounded-xl border border-border bg-surface-raised p-2 text-foreground shadow-xl">
                <ul>
                  {subcategories.map((subcategory) => (
                    <li key={subcategory.slug}>
                      <NavigationMenu.Link asChild>
                        <Link
                          href={buildProductsHref({
                            category: subcategory.slug,
                          })}
                          className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-surface-sunken"
                        >
                          <CategoryVisual
                            categorySlug={subcategory.slug}
                            className="size-14 shrink-0 rounded-lg"
                          />
                          <span>
                            <span className="block font-semibold">
                              {subcategory.name}
                            </span>
                            <span className="block text-sm text-foreground-muted">
                              {subcategory.description}
                            </span>
                          </span>
                        </Link>
                      </NavigationMenu.Link>
                    </li>
                  ))}
                  <li>
                    <NavigationMenu.Link asChild>
                      <Link
                        href={buildProductsHref({ category: category.slug })}
                        className="flex min-h-11 items-center rounded-lg px-3 font-semibold text-link transition-colors hover:bg-surface-sunken"
                      >
                        All {category.name.toLowerCase()}
                      </Link>
                    </NavigationMenu.Link>
                  </li>
                </ul>
              </NavigationMenu.Content>
            </NavigationMenu.Item>
          );
        })}
        <NavigationMenu.Item>
          <NavigationMenu.Link asChild active={isOffers}>
            <Link
              href={buildProductsHref({ onSale: true })}
              className={cn(itemClass, isOffers && 'font-bold text-link')}
            >
              Offers
            </Link>
          </NavigationMenu.Link>
        </NavigationMenu.Item>
      </NavigationMenu.List>
    </NavigationMenu.Root>
  );
}
