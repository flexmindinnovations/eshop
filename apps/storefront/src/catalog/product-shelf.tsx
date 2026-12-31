import Link from 'next/link';
import { useId } from 'react';
import type { ProductCard as ProductCardData } from '@eshop/shared-types';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Carousel } from '../ui/carousel';
import { ProductCard } from './product-card';

interface ProductShelfProps {
  title: string;
  products: ProductCardData[];
  /** Where "View all" goes. */
  href?: string;
}

/** A titled row of products that scrolls sideways. */
export function ProductShelf({ title, products, href }: ProductShelfProps) {
  const headingId = useId();

  if (products.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby={headingId}>
      <Card>
        <div className="mb-4 flex min-h-11 items-center justify-between gap-4">
          <h2 id={headingId} className="text-2xl">
            {title}
          </h2>
          {href !== undefined && (
            <Button asChild variant="link" size="text">
              <Link href={href}>
                View all<span className="sr-only">, {title}</span>
              </Link>
            </Button>
          )}
        </div>
        <Carousel
          label={`${title}, products`}
          slideClassName="basis-[58%] sm:basis-[36%] md:basis-1/4 lg:basis-1/5 2xl:basis-1/6"
          slides={products.map((product) => ({
            key: product.slug,
            content: <ProductCard product={product} />,
          }))}
        />
      </Card>
    </section>
  );
}
