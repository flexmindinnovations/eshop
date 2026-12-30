'use client';

import { useState, ViewTransition } from 'react';
import type { ProductCard as ProductCardData } from '@eshop/shared-types';
import { WishlistButton } from '../saved/wishlist-button';
import { Badge } from '../ui/badge';
import { getPictureTransitionName } from '../ui/page-transition';
import { Link } from '../ui/link';
import { ProductPrice } from './product-price';
import { ProductVisual } from './product-visual';
import { getSwatchColour } from './swatch-colours';

const MAX_SWATCHES = 4;

/** Rows of product cards. Cards use an h3, so the page needs an h2 above them. */
export function ProductGrid({ products }: { products: ProductCardData[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-12 md:grid-cols-3 2xl:grid-cols-4">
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
  const hiddenColours = product.colours.length - MAX_SWATCHES;

  // The link covers the whole card, so the focus outline goes around the card as well.
  return (
    <article className="group relative flex h-full flex-col rounded-3xl outline-offset-4 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-focus">
      <ViewTransition
        name={isOpening ? getPictureTransitionName(product.slug) : undefined}
        share="picture"
        default="none"
      >
        <div className="relative overflow-hidden rounded-3xl transition-transform group-has-[a:active]:scale-98">
          <ProductVisual
            productSlug={product.slug}
            imageUrl={product.image_url}
            colour={product.colours[0]}
            className="aspect-[4/5] w-full *:transition-transform *:duration-slow *:ease-standard group-hover:*:scale-106"
          />
          {!product.in_stock && (
            <Badge variant="danger" className="absolute bottom-3 left-3">
              Sold out
            </Badge>
          )}
        </div>
      </ViewTransition>

      <div className="flex flex-1 flex-col pt-4">
        <h3 className="line-clamp-2 font-sans text-sm leading-snug font-medium sm:text-base">
          <Link
            href={`/products/${product.slug}`}
            onNavigate={() => setIsOpening(true)}
            className="after:absolute after:inset-0 focus-visible:shadow-none focus-visible:outline-none"
          >
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-foreground-muted">{product.brand}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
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
                  className="size-3.5 rounded-full border border-border-strong"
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
        className="absolute top-3 right-3 z-10"
      />
    </article>
  );
}
