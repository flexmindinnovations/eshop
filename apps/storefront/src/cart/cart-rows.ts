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

/** The total of the lines that can be bought. */
export function getSubtotalPaise(rows: CartRow[]): number {
  let subtotal = 0;
  for (const row of rows) {
    if (row.status === 'ready') {
      subtotal += row.totalPaise;
    }
  }
  return subtotal;
}
