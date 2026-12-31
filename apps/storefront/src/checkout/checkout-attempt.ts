import type { ShippingAddress } from '@eshop/shared-types';

/**
 * What this tab remembers about paying. It uses sessionStorage, because an address must not
 * stay behind on a shared computer after the tab is closed.
 */

export interface OrderedLine {
  variantId: string;
  productSlug: string;
  imageUrl: string | null;
  colour: string | null;
  name: string;
  options: string;
  quantity: number;
  totalPaise: number;
}

export interface CheckoutAttempt {
  /** The Idempotency-Key. Repeating a request with it never creates a second order. */
  key: string;
  /** Everything the order depends on. A change needs a new key. */
  fingerprint: string;
  email: string;
  address: ShippingAddress;
  lines: OrderedLine[];
}

/** Shown on the confirmation page, which cannot get personal details from the API. */
export interface PlacedOrder extends CheckoutAttempt {
  orderId: string;
}

const ATTEMPT_KEY = 'eshop.checkout-attempt.v1';
const PLACED_KEY = 'eshop.placed-order.v1';

// A copy in memory, for browsers that block storage.
const memory = new Map<string, string>();

function read<Value>(storageKey: string): Value | null {
  let text = memory.get(storageKey) ?? null;
  try {
    text = sessionStorage.getItem(storageKey) ?? text;
    return text === null ? null : (JSON.parse(text) as Value);
  } catch {
    return null;
  }
}

function write(storageKey: string, value: unknown) {
  const text = JSON.stringify(value);
  memory.set(storageKey, text);
  try {
    sessionStorage.setItem(storageKey, text);
  } catch {
    // Storage is blocked or full.
  }
}

/** The checkout that was started and not finished. */
export function getCheckoutAttempt(): CheckoutAttempt | null {
  return read<CheckoutAttempt>(ATTEMPT_KEY);
}

export function saveCheckoutAttempt(attempt: CheckoutAttempt) {
  write(ATTEMPT_KEY, attempt);
}

export function clearCheckoutAttempt() {
  memory.delete(ATTEMPT_KEY);
  try {
    sessionStorage.removeItem(ATTEMPT_KEY);
  } catch {
    // Storage is blocked.
  }
}

export function savePlacedOrder(order: PlacedOrder) {
  write(PLACED_KEY, order);
}

export function getPlacedOrder(orderId: string): PlacedOrder | null {
  const order = read<PlacedOrder>(PLACED_KEY);
  return order !== null && order.orderId === orderId ? order : null;
}

/** A random key. crypto.randomUUID is missing on http pages, such as a phone on the local network. */
export function createCheckoutKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  );
}
