import { removeCartLine } from '../cart/cart-storage';
import {
  clearCheckoutAttempt,
  savePlacedOrder,
  type CheckoutAttempt,
} from './checkout-attempt';
import { cancelCheckout } from './checkout-api';

/** Empties the cart of what was ordered. Returns the address of the confirmation page. */
export function finishCheckout(
  attempt: CheckoutAttempt,
  orderId: string,
): string {
  for (const line of attempt.lines) {
    removeCartLine(line.variantId);
  }
  savePlacedOrder({ ...attempt, orderId });
  clearCheckoutAttempt();
  return `/checkout/orders/${orderId}`;
}

/**
 * Gives back the stock of a checkout that was not paid, so that the shopper's own order does
 * not make the last item look sold out. Returns the confirmation page when it was paid after all.
 */
export async function releaseCheckout(
  attempt: CheckoutAttempt,
): Promise<string | null> {
  const order = await cancelCheckout(attempt.key);
  if (
    order !== null &&
    order.status !== 'CANCELLED' &&
    order.status !== 'REFUNDED'
  ) {
    return finishCheckout(attempt, order.order_id);
  }
  clearCheckoutAttempt();
  return null;
}
