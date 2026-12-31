'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { NavigationMenu } from 'radix-ui';
import { CategoryVisual } from '../catalog/category-visual';
import { buildProductsHref } from '../catalog/product-filters';
import { cn } from '../core/cn';
import { Link } from '../ui/link';
import type { Department } from './department';

const itemClass =
  'flex h-11 items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors hover:bg-surface-sunken data-[state=open]:bg-surface-sunken';

/** The row of departments under the header, with a panel of subcategories for each. */
export function DepartmentMenu({ departments }: { departments: Department[] }) {
  const isProductList = usePathname() === '/products';
  const searchParams = useSearchParams();
  const currentCategory = isProductList ? searchParams.get('category') : null;
  const isOffers = isProductList && searchParams.get('on_sale') === '1';

  return (
    <NavigationMenu.Root aria-label="Departments" delayDuration={100}>
      <NavigationMenu.List className="flex">
        {departments.map(({ category, subcategories }) => {
          const isCurrent =
            category.slug === currentCategory ||
            subcategories.some((item) => item.slug === currentCategory);

          return (
            <NavigationMenu.Item key={category.slug} className="relative">
              <NavigationMenu.Trigger
                className={cn(
                  itemClass,
                  'cursor-pointer',
                  isCurrent && 'bg-surface-sunken',
                )}
              >
                {category.name}
              </NavigationMenu.Trigger>
              <NavigationMenu.Content className="popover-motion absolute top-full left-0 z-50 mt-2 w-88 rounded-3xl border border-border bg-surface-raised p-2 text-foreground shadow-xl">
                <ul>
                  {subcategories.map((subcategory) => (
                    <li key={subcategory.slug}>
                      <NavigationMenu.Link asChild>
                        <Link
                          href={buildProductsHref({
                            category: subcategory.slug,
                          })}
                          className="flex items-center gap-4 rounded-2xl p-2 transition-colors hover:bg-surface-sunken"
                        >
                          <CategoryVisual
                            categorySlug={subcategory.slug}
                            className="size-16 shrink-0 rounded-xl"
                          />
                          <span>
                            <span className="block font-medium">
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
                        className="flex min-h-11 items-center rounded-2xl px-3 font-medium transition-colors hover:bg-surface-sunken"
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
              className={cn(itemClass, isOffers && 'bg-surface-sunken')}
            >
              Offers
            </Link>
          </NavigationMenu.Link>
        </NavigationMenu.Item>
      </NavigationMenu.List>
    </NavigationMenu.Root>
  );
}
