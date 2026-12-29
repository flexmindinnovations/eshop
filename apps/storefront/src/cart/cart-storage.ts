/**
 * The cart, saved in the browser until customers can sign in and carts move to the API.
 *
 * It stores no names or prices, only which variants and how many. The drawer asks the
 * API for the current price and stock each time it opens.
 */

export interface CartLine {
  variantId: string;
  quantity: number;
}

const STORAGE_KEY = 'eshop.cart.v1';
// The API looks up at most 50 variants at once.
const MAX_LINES = 50;
const EMPTY_CART: CartLine[] = [];

let currentLines: CartLine[] | null = null;
const listeners = new Set<() => void>();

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

function readStorage(): CartLine[] {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? '[]',
    );
    return Array.isArray(saved) ? saved.filter(isCartLine) : EMPTY_CART;
  } catch {
    // Storage is blocked, or its content was damaged. Start with an empty cart.
    return EMPTY_CART;
  }
}

function saveLines(lines: CartLine[]): void {
  currentLines = lines;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Storage is blocked or full. The cart still works until the page is closed.
  }
  for (const listener of listeners) {
    listener();
  }
}

function handleStorageEvent(event: StorageEvent): void {
  // Another tab changed the cart. The key is null when that tab cleared everything.
  if (event.key === STORAGE_KEY || event.key === null) {
    currentLines = readStorage();
    for (const listener of listeners) {
      listener();
    }
  }
}

export function getCartLines(): CartLine[] {
  if (currentLines === null) {
    currentLines = readStorage();
  }
  return currentLines;
}

/** The server does not know the cart, so the first render is always empty. */
export function getServerCartLines(): CartLine[] {
  return EMPTY_CART;
}

export function subscribeToCart(listener: () => void): () => void {
  if (listeners.size === 0) {
    window.addEventListener('storage', handleStorageEvent);
  }
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener('storage', handleStorageEvent);
    }
  };
}

/** Adds to the quantity already in the cart, up to `maxQuantity` in total. */
export function addCartLine(
  variantId: string,
  quantity: number,
  maxQuantity: number,
): void {
  const lines = getCartLines();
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
  saveLines([newLine, ...lines].slice(0, MAX_LINES));
}

export function setCartQuantity(variantId: string, quantity: number): void {
  saveLines(
    getCartLines().map((line) =>
      line.variantId === variantId ? { variantId, quantity } : line,
    ),
  );
}

export function removeCartLine(variantId: string): void {
  saveLines(getCartLines().filter((line) => line.variantId !== variantId));
}
