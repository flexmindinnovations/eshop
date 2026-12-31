import Link from 'next/link';
import type { ProductCard as ProductCardData } from '@eshop/shared-types';
import { WishlistButton } from '../saved/wishlist-button';
import { Badge } from '../ui/badge';
import { ProductPrice } from './product-price';
import { ProductVisual } from './product-visual';
import { getSwatchColour } from './swatch-colours';

const MAX_SWATCHES = 4;

/** Rows of product cards. Cards use an h3, so the page needs an h2 above them. */
export function ProductGrid({ products }: { products: ProductCardData[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <li key={product.slug}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const hiddenColours = product.colours.length - MAX_SWATCHES;

  // The link covers the whole card, so the focus outline goes around the card as well.
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface-raised outline-offset-2 transition-shadow hover:shadow-lg has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-focus">
      <div className="relative overflow-hidden">
        <ProductVisual
          productSlug={product.slug}
          imageUrl={product.image_url}
          colour={product.colours[0]}
          className="aspect-square w-full *:transition-transform *:duration-slow group-hover:*:scale-105"
        />
        {!product.in_stock && (
          <Badge variant="danger" className="absolute bottom-3 left-3">
            Sold out
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        <p className="text-xs font-semibold tracking-wide text-foreground-muted uppercase">
          {product.brand}
        </p>
        <h3 className="line-clamp-2 font-sans text-sm font-medium sm:text-base">
          <Link
            href={`/products/${product.slug}`}
            className="after:absolute after:inset-0 focus-visible:shadow-none focus-visible:outline-none"
          >
            {product.name}
          </Link>
        </h3>
        <div className="mt-auto pt-2">
          <ProductPrice
            pricePaise={product.price_paise}
            compareAtPricePaise={product.compare_at_price_paise}
            isLowest={product.has_price_range}
          />
          {/* Always takes up space, so prices in one row of cards line up. */}
          <div className="mt-2 flex h-5 items-center gap-1.5">
            {product.colours.length > 0 && (
              <span className="sr-only">
                Colours: {product.colours.join(', ')}
              </span>
            )}
            {product.colours.slice(0, MAX_SWATCHES).map((colour) => (
              <span
                key={colour}
                aria-hidden="true"
                className="size-4 rounded-full border border-border-strong"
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
