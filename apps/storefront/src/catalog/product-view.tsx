'use client';

import { useState, ViewTransition } from 'react';
import type { ProductDetail, VariantDetail } from '@eshop/shared-types';
import { useCart } from '../cart/cart-provider';
import { cn } from '../core/cn';
import { PincodeCheck } from '../delivery/pincode-check';
import { WishlistButton } from '../saved/wishlist-button';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { getPictureTransitionName } from '../ui/page-transition';
import { QuantityStepper } from '../ui/quantity-stepper';
import { PRODUCT_STAGE_CLASS, ProductGallery } from './product-gallery';
import { ProductPrice } from './product-price';
import { ProductVisual } from './product-visual';
import { VariantPicker } from './variant-picker';
import { getInitialVariant, getOptionGroups } from './variant-selection';

const LOW_STOCK_LIMIT = 5;

/** The top of a product page: a large picture, and everything needed to buy beside it. */
export function ProductView({ product }: { product: ProductDetail }) {
  const { addToCart, openCart } = useCart();
  const [selected, setSelected] = useState(() =>
    getInitialVariant(product.variants),
  );
  const [quantity, setQuantity] = useState(1);

  const isSoldOut = selected.available_quantity === 0;

  function handleSelect(variant: VariantDetail) {
    setSelected(variant);
    // The new variant can have less stock than the quantity already chosen.
    setQuantity(Math.max(1, Math.min(quantity, variant.available_quantity)));
  }

  function handleAddToCart() {
    if (isSoldOut) {
      return;
    }
    addToCart(selected.id, quantity, selected.available_quantity);
    openCart();
  }

  const addToCartButton = (
    <Button
      size="large"
      className="w-full sm:flex-1"
      aria-disabled={isSoldOut}
      onClick={handleAddToCart}
    >
      {isSoldOut ? 'Sold out' : 'Add to cart'}
    </Button>
  );

  return (
    <>
      <div className="mt-1 grid gap-x-8 gap-y-5 md:grid-cols-2 lg:grid-cols-[minmax(0,33rem)_minmax(0,1fr)] lg:gap-x-12">
        <div className="relative md:sticky md:top-18 lg:top-28 md:self-start">
          {product.media.length > 0 ? (
            <ProductGallery
              productSlug={product.slug}
              productName={product.name}
              media={product.media}
            />
          ) : (
            <ViewTransition
              name={getPictureTransitionName(product.slug)}
              share="picture"
              default="none"
            >
              <div>
                <ProductVisual
                  productSlug={product.slug}
                  colour={selected.options.Colour}
                  className={cn(
                    PRODUCT_STAGE_CLASS,
                    'transition-colors duration-slow *:size-auto *:h-[86%]',
                  )}
                />
              </div>
            </ViewTransition>
          )}
          <WishlistButton
            productSlug={product.slug}
            productName={product.name}
            className="absolute top-3 right-3"
          />
        </div>

        <div className="space-y-5 lg:max-w-xl">
          <div>
            <p className="text-foreground-muted">{product.brand}</p>
            <h1 className="mt-0.5 text-4xl">{product.name}</h1>
            <div className="mt-3">
              <ProductPrice
                pricePaise={selected.price_paise}
                compareAtPricePaise={selected.compare_at_price_paise}
                size="large"
              />
              <p className="text-xs text-foreground-muted">
                Price includes GST
              </p>
            </div>
          </div>

          <VariantPicker
            variants={product.variants}
            selected={selected}
            onSelect={handleSelect}
          />

          <div className="space-y-3">
            <div role="status">
              <StockMessage availableQuantity={selected.available_quantity} />
            </div>
            <div className="flex items-center gap-3">
              {!isSoldOut && (
                <QuantityStepper
                  itemName={product.name}
                  quantity={quantity}
                  max={selected.available_quantity}
                  onChange={setQuantity}
                />
              )}
              {/* On phones this button is in the bar at the bottom of the screen. */}
              <div className="hidden flex-1 sm:flex">{addToCartButton}</div>
            </div>
          </div>

          <section
            aria-labelledby="delivery-heading"
            className="border-t border-border pt-4"
          >
            <h2
              id="delivery-heading"
              className="mb-2 font-sans text-base font-medium"
            >
              Delivery
            </h2>
            <PincodeCheck />
          </section>
        </div>
      </div>

      <ProductDetails product={product} selected={selected} />

      <div className="sticky bottom-0 z-30 -mx-gutter border-t border-border bg-surface-raised px-gutter py-2 sm:hidden">
        {addToCartButton}
      </div>
    </>
  );
}

function StockMessage({ availableQuantity }: { availableQuantity: number }) {
  if (availableQuantity === 0) {
    return (
      <Badge variant="danger" className="text-xs">
        Sold out
      </Badge>
    );
  }
  if (availableQuantity <= LOW_STOCK_LIMIT) {
    return (
      <Badge variant="warning" className="text-xs">
        Only {availableQuantity} left
      </Badge>
    );
  }
  return (
    <Badge variant="success" className="text-xs">
      In stock
    </Badge>
  );
}

function ProductDetails({
  product,
  selected,
}: {
  product: ProductDetail;
  selected: VariantDetail;
}) {
  const specifications = [
    { name: 'Brand', value: product.brand },
    { name: 'Category', value: product.category_name },
    ...getOptionGroups(product.variants).map((group) => ({
      name: group.name,
      value: group.values.join(', '),
    })),
    { name: 'SKU', value: selected.sku },
  ];

  return (
    <div className="mt-section grid gap-x-12 gap-y-6 border-t border-border pt-6 md:grid-cols-2">
      <section aria-labelledby="description-heading">
        <h2 id="description-heading" className="mb-2 text-2xl">
          About this product
        </h2>
        <p className="max-w-prose text-foreground-muted">
          {product.description}
        </p>
      </section>
      <section aria-labelledby="specifications-heading">
        <h2 id="specifications-heading" className="mb-1 text-2xl">
          Specifications
        </h2>
        <dl className="divide-y divide-border">
          {specifications.map((specification) => (
            <div
              key={specification.name}
              className="grid grid-cols-[8rem_1fr] gap-4 py-2"
            >
              <dt className="text-foreground-muted">{specification.name}</dt>
              <dd>{specification.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
