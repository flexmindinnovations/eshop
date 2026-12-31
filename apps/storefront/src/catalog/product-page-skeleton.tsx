'use client';

import { useParams } from 'next/navigation';
import { ViewTransition } from 'react';
import { cn } from '../core/cn';
import { getPictureTransitionName } from '../ui/page-transition';
import { LoadingArea, Skeleton } from '../ui/skeleton';
import { BreadcrumbsSkeleton } from './catalog-skeletons';
import { getOpenedProduct } from './opened-product';
import { ProductImage } from './product-image';
import { PRODUCT_COLUMNS_CLASS, PRODUCT_STAGE_CLASS } from './product-layout';
import { ProductPrice } from './product-price';
import { ProductVisual } from './product-visual';

/**
 * A product page before its product is there. After a press on a product card it already
 * shows the picture, name and price from that card. Tall enough to keep the footer off the screen.
 */
export function ProductPageSkeleton() {
  const { slug } = useParams<{ slug: string }>();
  const product = getOpenedProduct(slug);

  return (
    <div className="page-width min-h-dvh pt-2 pb-section">
      <BreadcrumbsSkeleton />
      <div className={PRODUCT_COLUMNS_CLASS}>
        <ViewTransition
          name={product === null ? undefined : getPictureTransitionName(slug)}
          share="picture"
          default="none"
        >
          <div>
            {product === null && <Skeleton className={PRODUCT_STAGE_CLASS} />}
            {product !== null && product.image_url === null && (
              <ProductVisual
                productSlug={slug}
                colour={product.colours[0]}
                className={cn(PRODUCT_STAGE_CLASS, '*:size-auto *:h-[86%]')}
              />
            )}
            {product !== null && product.image_url !== null && (
              <div
                className={cn(PRODUCT_STAGE_CLASS, 'overflow-hidden bg-tile')}
              >
                <ProductImage
                  src={product.image_url}
                  alt=""
                  isUrgent
                  className="size-full"
                />
              </div>
            )}
          </div>
        </ViewTransition>

        <div className="space-y-5 lg:max-w-xl">
          {product !== null && (
            <div>
              <p className="text-foreground-muted">{product.brand}</p>
              <h1 className="mt-0.5 text-4xl">{product.name}</h1>
              <div className="mt-3">
                <ProductPrice
                  pricePaise={product.price_paise}
                  compareAtPricePaise={product.compare_at_price_paise}
                  isLowest={product.has_price_range}
                  size="large"
                />
                <p className="text-xs text-foreground-muted">
                  Price includes GST
                </p>
              </div>
            </div>
          )}
          <LoadingArea label="Loading the product" className="space-y-5">
            {product === null && (
              <div>
                <Skeleton className="h-4 w-24" />
                <Skeleton className="mt-2 h-8 w-4/5" />
                <Skeleton className="mt-4 h-8 w-36" />
              </div>
            )}
            <div className="space-y-3">
              <Skeleton className="h-4 w-20" />
              <div className="flex gap-2">
                <Skeleton className="h-control w-20 rounded-full" />
                <Skeleton className="h-control w-20 rounded-full" />
                <Skeleton className="h-control w-20 rounded-full" />
              </div>
            </div>
            <div className="flex gap-3">
              <Skeleton className="h-11 w-32 rounded-full" />
              <Skeleton className="hidden h-11 flex-1 rounded-full sm:block" />
            </div>
          </LoadingArea>
        </div>
      </div>
    </div>
  );
}
