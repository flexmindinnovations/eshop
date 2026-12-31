'use client';

import { useState, ViewTransition } from 'react';
import type { ProductCard as ProductCardData } from '@eshop/shared-types';
import { cn } from '../core/cn';
import { WishlistButton } from '../saved/wishlist-button';
import { Badge } from '../ui/badge';
import { getPictureTransitionName } from '../ui/page-transition';
import { Link } from '../ui/link';
import { rememberOpenedProduct } from './opened-product';
import { PRODUCT_GRID_CLASS } from './product-layout';
import { ProductPrice } from './product-price';
import { ProductVisual } from './product-visual';
import { getSwatchColour } from './swatch-colours';

const MAX_SWATCHES = 4;

/** Rows of product cards. Cards use an h3, so the page needs an h2 above them. */
export function ProductGrid({
  products,
  className,
}: {
  products: ProductCardData[];
  className?: string;
}) {
  return (
    <ul className={cn(PRODUCT_GRID_CLASS, className)}>
      {products.map((product) => (
        <li key={product.slug}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}

/** A large picture with a few quiet lines below it. No box: the picture is the card. */
export function ProductCard({ product }: { product: ProductCardData }) {
  // Only the opened card is named. The same product can be on a page twice, and a name cannot.
  const [isOpening, setIsOpening] = useState(false);

  function handleNavigate() {
    setIsOpening(true);
    // The product page shows this card's picture, name and price while it loads the rest.
    rememberOpenedProduct(product);
  }

  const hiddenColours = product.colours.length - MAX_SWATCHES;

  // The link covers the whole card, so the focus outline goes around the card as well.
  return (
    <article className="group relative flex h-full flex-col rounded-xl outline-offset-2 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-focus">
      <ViewTransition
        name={isOpening ? getPictureTransitionName(product.slug) : undefined}
        share="picture"
        default="none"
      >
        <div className="relative overflow-hidden rounded-xl transition-transform group-has-[a:active]:scale-98">
          <ProductVisual
            productSlug={product.slug}
            imageUrl={product.image_url}
            colour={product.colours[0]}
            className="aspect-square w-full *:transition-transform *:duration-slow *:ease-standard group-hover:*:scale-106"
          />
          {!product.in_stock && (
            <Badge variant="danger" className="absolute bottom-2 left-2">
              Sold out
            </Badge>
          )}
        </div>
      </ViewTransition>

      <div className="flex flex-1 flex-col pt-2">
        <h3 className="order-1 line-clamp-2 font-sans text-sm leading-snug font-normal sm:text-base">
          <Link
            href={`/products/${product.slug}`}
            onNavigate={handleNavigate}
            className="after:absolute after:inset-0 focus-visible:shadow-none focus-visible:outline-none"
          >
            {product.name}
          </Link>
        </h3>
        <p className="text-xs text-foreground-muted">{product.brand}</p>
        <div className="order-2 mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <ProductPrice
            pricePaise={product.price_paise}
            compareAtPricePaise={product.compare_at_price_paise}
            isLowest={product.has_price_range}
          />
          {product.colours.length > 0 && (
            <div className="flex h-5 items-center gap-1.5">
              <span className="sr-only">
                Colours: {product.colours.join(', ')}
              </span>
              {product.colours.slice(0, MAX_SWATCHES).map((colour) => (
                <span
                  key={colour}
                  aria-hidden="true"
                  className="size-3 rounded-full border border-border-strong"
                  style={{ backgroundColor: getSwatchColour(colour) }}
                />
              ))}
              {hiddenColours > 0 && (
                <span
                  aria-hidden="true"
                  className="text-xs text-foreground-muted"
                >
                  +{hiddenColours}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* After the link in the page order, and above it so it can be pressed. */}
      <WishlistButton
        productSlug={product.slug}
        productName={product.name}
        className="absolute top-2 right-2 z-10"
      />
    </article>
  );
}
