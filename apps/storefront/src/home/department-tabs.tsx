'use client';

import { Tabs } from 'radix-ui';
import type { ProductCard as ProductCardData } from '@eshop/shared-types';
import { ProductCard } from '../catalog/product-card';
import { buildProductsHref } from '../catalog/product-filters';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { DEPARTMENT_GRID_CLASS } from './home-layout';

export interface DepartmentProducts {
  slug: string;
  name: string;
  products: ProductCardData[];
}

/** The newest products of one department at a time. The department names are the heading. */
export function DepartmentTabs({
  departments,
}: {
  departments: DepartmentProducts[];
}) {
  if (departments.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="departments-heading">
      <h2 id="departments-heading" className="sr-only">
        New in each department
      </h2>
      <Tabs.Root defaultValue={departments[0].slug}>
        <Tabs.List
          aria-labelledby="departments-heading"
          className="mb-3 flex flex-wrap gap-x-5 sm:gap-x-7"
        >
          {departments.map((department) => (
            <Tabs.Trigger
              key={department.slug}
              value={department.slug}
              className="min-h-control cursor-pointer rounded-md font-heading text-xl font-semibold text-foreground-muted decoration-2 underline-offset-6 transition-colors hover:text-foreground data-[state=active]:text-foreground data-[state=active]:underline sm:text-3xl"
            >
              {department.name}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {departments.map((department) => (
          <Tabs.Content
            key={department.slug}
            value={department.slug}
            className="rounded-xl outline-offset-4 data-[state=active]:animate-fade-in"
          >
            <ul className={DEPARTMENT_GRID_CLASS}>
              {department.products.map((product) => (
                <li key={product.slug}>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>
            <Button asChild variant="outline" className="mt-5">
              <Link href={buildProductsHref({ category: department.slug })}>
                All {department.name.toLowerCase()}
              </Link>
            </Button>
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </section>
  );
}
