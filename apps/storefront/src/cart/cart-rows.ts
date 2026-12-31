import type { CartVariant } from '@eshop/shared-types';
import type { CartLine } from './cart-storage';

export type CartRow =
  | { status: 'loading'; variantId: string }
  /** The API no longer sells this variant. */
  | { status: 'unavailable'; variantId: string }
  | { status: 'sold_out'; variantId: string; variant: CartVariant }
  | {
      status: 'ready';
      variantId: string;
      variant: CartVariant;
      quantity: number;
      totalPaise: number;
      /** The cart asked for more than there is, so `quantity` was lowered. */
      wasLowered: boolean;
    };

/**
 * Joins the saved cart lines with what the API says about them now.
 * `isUpToDate` is false while details for some lines are still on their way.
 */
export function buildCartRows(
  lines: CartLine[],
  variants: CartVariant[],
  isUpToDate: boolean,
): CartRow[] {
  return lines.map((line): CartRow => {
    const { variantId } = line;
    const variant = variants.find((item) => item.id === variantId);

    if (variant === undefined) {
      return { status: isUpToDate ? 'unavailable' : 'loading', variantId };
    }
    if (variant.available_quantity === 0) {
      return { status: 'sold_out', variantId, variant };
    }

    const quantity = Math.min(line.quantity, variant.available_quantity);
    return {
      status: 'ready',
      variantId,
      variant,
      quantity,
      totalPaise: quantity * variant.price_paise,
      wasLowered: quantity < line.quantity,
    };
  });
}

export interface CartTotals {
  itemCount: number;
  /** What the items cost before their discounts. */
  fullPricePaise: number;
  subtotalPaise: number;
}

/** Totals of the lines that can be bought. */
export function getCartTotals(rows: CartRow[]): CartTotals {
  const totals: CartTotals = {
    itemCount: 0,
    fullPricePaise: 0,
    subtotalPaise: 0,
  };
  for (const row of rows) {
    if (row.status === 'ready') {
      const fullPrice =
        row.variant.compare_at_price_paise ?? row.variant.price_paise;
      totals.itemCount += row.quantity;
      totals.fullPricePaise += row.quantity * fullPrice;
      totals.subtotalPaise += row.totalPaise;
    }
  }
  return totals;
}
