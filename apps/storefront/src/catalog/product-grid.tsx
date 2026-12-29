import Link from 'next/link';
import type { ProductCard } from '@eshop/shared-types';
import { getDiscountPercent, ProductPrice } from './product-price';
import { ProductVisual } from './product-visual';
import { getSwatchColour } from './swatch-colours';

const MAX_SWATCHES = 4;

interface ProductGridProps {
  products: ProductCard[];
  /** The level that fits below the heading above the grid. */
  headingLevel: 'h2' | 'h3';
}

export function ProductGrid({ products, headingLevel }: ProductGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <li key={product.slug}>
          <ProductGridCard product={product} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}

function ProductGridCard({
  product,
  headingLevel: Heading,
}: {
  product: ProductCard;
  headingLevel: 'h2' | 'h3';
}) {
  const discount = getDiscountPercent(
    product.price_paise,
    product.compare_at_price_paise,
  );
  const hiddenColours = product.colours.length - MAX_SWATCHES;

  // The link covers the whole card, so the focus outline goes around the card as well.
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface-raised outline-offset-2 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-focus">
      <div className="relative overflow-hidden">
        <ProductVisual
          categorySlug={product.category_slug}
          colour={product.colours[0]}
          className="aspect-[4/5] w-full transition-transform duration-slow group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5 text-xs font-semibold">
          {!product.in_stock && (
            <span className="rounded-md bg-danger-subtle px-2 py-1 text-danger">
              Sold out
            </span>
          )}
          {product.in_stock && discount > 0 && (
            <span className="rounded-md bg-accent-subtle px-2 py-1 text-on-accent-subtle">
              {discount}% off
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        <p className="text-sm text-foreground-muted">{product.brand}</p>
        <Heading className="text-base font-semibold">
          <Link
            href={`/products/${product.slug}`}
            className="after:absolute after:inset-0 focus-visible:shadow-none focus-visible:outline-none"
          >
            {product.name}
          </Link>
        </Heading>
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
    </article>
  );
}
