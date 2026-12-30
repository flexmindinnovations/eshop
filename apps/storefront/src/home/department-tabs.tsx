'use client';

import { Tabs } from 'radix-ui';
import type { ProductCard as ProductCardData } from '@eshop/shared-types';
import { ProductCard } from '../catalog/product-card';
import { buildProductsHref } from '../catalog/product-filters';
import { Button } from '../ui/button';
import { Link } from '../ui/link';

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
          className="mb-8 flex flex-wrap gap-x-6 gap-y-1 sm:gap-x-10"
        >
          {departments.map((department) => (
            <Tabs.Trigger
              key={department.slug}
              value={department.slug}
              className="min-h-11 cursor-pointer rounded-md font-heading text-2xl font-semibold text-foreground-muted decoration-2 underline-offset-8 transition-colors hover:text-foreground data-[state=active]:text-foreground data-[state=active]:underline sm:text-4xl"
            >
              {department.name}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {departments.map((department) => (
          <Tabs.Content
            key={department.slug}
            value={department.slug}
            className="rounded-3xl outline-offset-8 data-[state=active]:animate-fade-in"
          >
            <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
              {department.products.map((product) => (
                <li key={product.slug}>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>
            <Button asChild variant="outline" className="mt-10">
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
