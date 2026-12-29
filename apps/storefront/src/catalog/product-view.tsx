'use client';

import { ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import type { ProductDetail, VariantDetail } from '@eshop/shared-types';
import { useCart } from '../cart/cart-provider';
import { PincodeCheck } from '../delivery/pincode-check';
import { primaryButton } from '../ui/button-styles';
import { QuantityStepper } from '../ui/quantity-stepper';
import { getDiscountPercent, ProductPrice } from './product-price';
import { ProductVisual } from './product-visual';
import { VariantPicker } from './variant-picker';
import { getInitialVariant } from './variant-selection';

const LOW_STOCK_LIMIT = 5;

export function ProductView({ product }: { product: ProductDetail }) {
  const { addToCart, openCart } = useCart();
  const [selected, setSelected] = useState(() =>
    getInitialVariant(product.variants),
  );
  const [quantity, setQuantity] = useState(1);

  const isSoldOut = selected.available_quantity === 0;
  const discount = getDiscountPercent(
    selected.price_paise,
    selected.compare_at_price_paise,
  );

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

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
      <ProductVisual
        categorySlug={product.category_slug}
        colour={selected.options.Colour}
        className="aspect-square w-full rounded-3xl border border-border lg:sticky lg:top-28 lg:self-start"
      />

      <div className="space-y-6">
        <div>
          <p className="text-foreground-muted">{product.brand}</p>
          <h1 className="text-4xl">{product.name}</h1>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-3">
            <ProductPrice
              pricePaise={selected.price_paise}
              compareAtPricePaise={selected.compare_at_price_paise}
              size="large"
            />
            {discount > 0 && (
              <span className="rounded-md bg-accent-subtle px-2 py-1 text-sm font-semibold text-on-accent-subtle">
                {discount}% off
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-foreground-muted">
            Price includes GST
          </p>
        </div>

        <VariantPicker
          variants={product.variants}
          selected={selected}
          onSelect={handleSelect}
        />

        <div role="status">
          <StockMessage availableQuantity={selected.available_quantity} />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isSoldOut && (
            <QuantityStepper
              itemName={product.name}
              quantity={quantity}
              max={selected.available_quantity}
              onChange={setQuantity}
            />
          )}
          <button
            type="button"
            className={`${primaryButton} flex-1 py-3`}
            aria-disabled={isSoldOut}
            onClick={handleAddToCart}
          >
            <ShoppingBag aria-hidden="true" className="size-5" />
            {isSoldOut ? 'Sold out' : 'Add to cart'}
          </button>
        </div>

        <PincodeCheck />

        <section aria-labelledby="product-details-heading">
          <h2 id="product-details-heading" className="mb-2 text-xl">
            Product details
          </h2>
          <p className="max-w-prose text-foreground-muted">
            {product.description}
          </p>
          <p className="mt-3 text-sm text-foreground-muted">
            SKU: {selected.sku}
          </p>
        </section>
      </div>
    </div>
  );
}

function StockMessage({ availableQuantity }: { availableQuantity: number }) {
  const badge = 'inline-block rounded-md px-2.5 py-1 text-sm font-medium';

  if (availableQuantity === 0) {
    return (
      <span className={`${badge} bg-danger-subtle text-danger`}>Sold out</span>
    );
  }
  if (availableQuantity <= LOW_STOCK_LIMIT) {
    return (
      <span className={`${badge} bg-warning-subtle text-warning`}>
        Only {availableQuantity} left
      </span>
    );
  }
  return (
    <span className={`${badge} bg-success-subtle text-success`}>In stock</span>
  );
}
