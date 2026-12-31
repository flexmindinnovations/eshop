import { createBrowserStore, type BrowserStore } from '../core/browser-store';

/**
 * The cart, saved in the browser until customers can sign in and carts move to the API.
 *
 * It stores no names or prices, only which variants and how many. The drawer and the
 * cart page ask the API for the current price and stock.
 */

export interface CartLine {
  variantId: string;
  quantity: number;
}

// The API looks up at most 50 variants at once.
const MAX_LINES = 50;
const EMPTY_CART: CartLine[] = [];

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const line = value as Partial<CartLine>;
  return (
    typeof line.variantId === 'string' &&
    Number.isInteger(line.quantity) &&
    Number(line.quantity) > 0
  );
}

export const cartStore: BrowserStore<CartLine[]> = createBrowserStore(
  'eshop.cart.v1',
  EMPTY_CART,
  (saved) => (Array.isArray(saved) ? saved.filter(isCartLine) : EMPTY_CART),
);

/** Adds to the quantity already in the cart, up to `maxQuantity` in total. */
export function addCartLine(
  variantId: string,
  quantity: number,
  maxQuantity: number,
): void {
  const lines = cartStore.get();
  const existing = lines.find((line) => line.variantId === variantId);

  if (existing !== undefined) {
    setCartQuantity(
      variantId,
      Math.min(existing.quantity + quantity, maxQuantity),
    );
    return;
  }

  const newLine: CartLine = {
    variantId,
    quantity: Math.min(quantity, maxQuantity),
  };
  // The newest line comes first. Past the limit, the oldest line drops out.
  cartStore.set([newLine, ...lines].slice(0, MAX_LINES));
}

export function setCartQuantity(variantId: string, quantity: number): void {
  cartStore.set(
    cartStore
      .get()
      .map((line) =>
        line.variantId === variantId ? { variantId, quantity } : line,
      ),
  );
}

export function removeCartLine(variantId: string): void {
  cartStore.set(cartStore.get().filter((line) => line.variantId !== variantId));
}
