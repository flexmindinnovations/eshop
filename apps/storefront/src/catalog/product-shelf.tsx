import { useId } from 'react';
import type { ProductCard as ProductCardData } from '@eshop/shared-types';
import { Button } from '../ui/button';
import { Carousel } from '../ui/carousel';
import { Link } from '../ui/link';
import { ProductCard } from './product-card';
import { SHELF_SLIDE_CLASS } from './product-layout';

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
      <Carousel
        label={`${title}, products`}
        slideClassName={SHELF_SLIDE_CLASS}
        header={
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 id={headingId} className="text-3xl">
              {title}
            </h2>
            {href !== undefined && (
              <Button asChild variant="link" size="text" className="px-0">
                <Link href={href}>
                  View all<span className="sr-only">, {title}</span>
                </Link>
              </Button>
            )}
          </div>
        }
        slides={products.map((product) => ({
          key: product.slug,
          content: <ProductCard product={product} />,
        }))}
      />
    </section>
  );
}
