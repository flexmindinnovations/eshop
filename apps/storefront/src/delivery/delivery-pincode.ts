import { createBrowserStore, type BrowserStore } from '../core/browser-store';

// Indian pincodes have six digits and never start with 0.
const PINCODE_PATTERN = /^[1-9][0-9]{5}$/;

export function isPincode(text: string): boolean {
  return PINCODE_PATTERN.test(text);
}

/** Where the shopper wants deliveries, chosen in the header or on a product page. */
export const deliveryPincodeStore: BrowserStore<string | null> =
  createBrowserStore<string | null>('eshop.pincode.v1', null, (saved) =>
    typeof saved === 'string' && isPincode(saved) ? saved : null,
  );
