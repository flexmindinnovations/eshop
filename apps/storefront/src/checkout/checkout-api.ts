import type {
  CheckoutCancellation,
  CheckoutProblem,
  CheckoutRequest,
  CheckoutResponse,
  OrderPaymentStatus,
} from '@eshop/shared-types';
import { sendAsCustomer } from '../auth/auth-session';
import { ApiError, getJson, sendRequest } from '../core/api-client';

// The API itself waits up to 10 seconds for Razorpay, and may ask it twice.
const CHECKOUT_TIMEOUT_MS = 25_000;

/** Creates the order, or returns the one that this key made before. */
export function startCheckout(
  key: string,
  request: CheckoutRequest,
  isSignedIn: boolean,
): Promise<CheckoutResponse> {
  const options = {
    headers: { 'Idempotency-Key': key },
    timeoutMs: CHECKOUT_TIMEOUT_MS,
  };
  return isSignedIn
    ? sendAsCustomer<CheckoutResponse>('POST', '/checkout', request, options)
    : sendRequest<CheckoutResponse>('/checkout', {
        method: 'POST',
        body: request,
        ...options,
      });
}

/** Gives back the stock of an unpaid order. Null when this key made no order. */
export function cancelCheckout(
  key: string,
): Promise<CheckoutCancellation | null> {
  return sendRequest<CheckoutCancellation | null>('/checkout/cancel', {
    method: 'POST',
    headers: { 'Idempotency-Key': key },
    timeoutMs: CHECKOUT_TIMEOUT_MS,
  });
}

export function fetchOrderStatus(
  orderId: string,
  signal: AbortSignal,
): Promise<OrderPaymentStatus> {
  return getJson<OrderPaymentStatus>(
    `/checkout/orders/${encodeURIComponent(orderId)}`,
    { signal },
  );
}

/** The reason why the API refused the checkout, when it is one the shopper can act on. */
export function getCheckoutProblem(error: unknown): CheckoutProblem | null {
  if (error instanceof ApiError && error.status === 409) {
    return error.problem as CheckoutProblem | null;
  }
  return null;
}
