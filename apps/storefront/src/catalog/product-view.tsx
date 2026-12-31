'use client';

import { ShoppingCart, Truck } from 'lucide-react';
import { useState } from 'react';
import type { ProductDetail, VariantDetail } from '@eshop/shared-types';
import { useCart } from '../cart/cart-provider';
import { PincodeCheck } from '../delivery/pincode-check';
import { WishlistButton } from '../saved/wishlist-button';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { QuantityStepper } from '../ui/quantity-stepper';
import { ProductGallery } from './product-gallery';
import { ProductPrice } from './product-price';
import { ProductVisual } from './product-visual';
import { VariantPicker } from './variant-picker';
import { getInitialVariant, getOptionGroups } from './variant-selection';

const LOW_STOCK_LIMIT = 5;

/** The top of a product page: picture, choices, and the box to buy it. */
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
      className="w-full"
      aria-disabled={isSoldOut}
      onClick={handleAddToCart}
    >
      <ShoppingCart aria-hidden="true" className="size-5" />
      {isSoldOut ? 'Sold out' : 'Add to cart'}
    </Button>
  );

  return (
    <>
      <Card className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] xl:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_20rem]">
        <div className="relative lg:sticky lg:top-32 lg:self-start xl:row-span-2">
          {product.media.length > 0 ? (
            <ProductGallery productName={product.name} media={product.media} />
          ) : (
            <ProductVisual
              productSlug={product.slug}
              colour={selected.options.Colour}
              className="aspect-square w-full rounded-xl"
            />
          )}
          <WishlistButton
            productSlug={product.slug}
            productName={product.name}
            className="absolute top-3 right-3"
          />
        </div>

        <div className="space-y-6">
          <div>
            <p className="font-semibold text-link">{product.brand}</p>
            <h1 className="mt-1 text-3xl">{product.name}</h1>
          </div>
          <div className="border-y border-border py-4">
            <ProductPrice
              pricePaise={selected.price_paise}
              compareAtPricePaise={selected.compare_at_price_paise}
              size="large"
            />
            <p className="mt-1 text-sm text-foreground-muted">
              Price includes GST
            </p>
          </div>
          <VariantPicker
            variants={product.variants}
            selected={selected}
            onSelect={handleSelect}
          />
        </div>

        <div className="space-y-5 lg:col-start-2 xl:col-start-3 xl:row-start-1 xl:self-start xl:rounded-xl xl:border xl:border-border xl:p-5">
          <div role="status">
            <StockMessage availableQuantity={selected.available_quantity} />
          </div>
          {!isSoldOut && (
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold">Quantity</span>
              <QuantityStepper
                itemName={product.name}
                quantity={quantity}
                max={selected.available_quantity}
                onChange={setQuantity}
              />
            </div>
          )}
          {/* On phones this button is in the bar at the bottom of the screen. */}
          <div className="hidden sm:block">{addToCartButton}</div>
          <section
            aria-labelledby="delivery-heading"
            className="border-t border-border pt-5"
          >
            <h2
              id="delivery-heading"
              className="mb-3 flex items-center gap-2 font-sans text-base font-semibold"
            >
              <Truck aria-hidden="true" className="size-5" />
              Delivery
            </h2>
            <PincodeCheck />
          </section>
        </div>
      </Card>

      <ProductDetails product={product} selected={selected} />

      <div className="sticky bottom-0 z-30 -mx-gutter border-t border-border bg-surface-raised px-gutter py-3 sm:hidden">
        {addToCartButton}
      </div>
    </>
  );
}

function StockMessage({ availableQuantity }: { availableQuantity: number }) {
  if (availableQuantity === 0) {
    return (
      <Badge variant="danger" className="text-sm">
        Sold out
      </Badge>
    );
  }
  if (availableQuantity <= LOW_STOCK_LIMIT) {
    return (
      <Badge variant="warning" className="text-sm">
        Only {availableQuantity} left
      </Badge>
    );
  }
  return (
    <Badge variant="success" className="text-sm">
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
    <Card className="grid gap-8 md:grid-cols-2">
      <section aria-labelledby="description-heading">
        <h2 id="description-heading" className="mb-3 text-xl">
          About this product
        </h2>
        <p className="max-w-prose">{product.description}</p>
      </section>
      <section aria-labelledby="specifications-heading">
        <h2 id="specifications-heading" className="mb-3 text-xl">
          Specifications
        </h2>
        <dl className="divide-y divide-border">
          {specifications.map((specification) => (
            <div
              key={specification.name}
              className="grid grid-cols-[8rem_1fr] gap-4 py-2.5"
            >
              <dt className="text-foreground-muted">{specification.name}</dt>
              <dd>{specification.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Card>
  );
}
