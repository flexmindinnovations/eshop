'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import type {
  AccountUser,
  CheckoutProblem,
  CheckoutRequest,
} from '@eshop/shared-types';
import { focusFirstError } from '../auth/validation';
import { describeOptions } from '../cart/cart-line';
import { useCart } from '../cart/cart-provider';
import { getCartTotals, type CartRow } from '../cart/cart-rows';
import { useCartRows } from '../cart/use-cart-rows';
import { ApiError, getErrorMessage } from '../core/api-client';
import { refreshBrowserData } from '../core/refresh';
import { deliveryPincodeStore } from '../delivery/delivery-pincode';
import { usePincodeDelivery } from '../delivery/use-pincode-delivery';
import { Alert } from '../ui/alert';
import { AddressFields, ContactFields } from './checkout-fields';
import {
  createCheckoutKey,
  getCheckoutAttempt,
  saveCheckoutAttempt,
  clearCheckoutAttempt,
  type CheckoutAttempt,
  type OrderedLine,
} from './checkout-attempt';
import { getCheckoutProblem, startCheckout } from './checkout-api';
import {
  cleanDetails,
  getDetailErrors,
  type CheckoutDetailErrors,
  type CheckoutDetails,
} from './checkout-details';
import { finishCheckout, releaseCheckout } from './finish-checkout';
import { OrderSummary } from './order-summary';
import { loadRazorpay, openRazorpay } from './razorpay';

interface CheckoutFormProps {
  user: AccountUser | null;
  initialDetails: CheckoutDetails;
  /** Called with the address of the confirmation page. */
  onDone: (orderPath: string) => void;
}

const CART_CHANGED_MESSAGE =
  'Prices or stock changed while you were here. We updated your order. Please check it and try again.';

function toOrderedLines(rows: CartRow[]): OrderedLine[] {
  const lines: OrderedLine[] = [];
  for (const row of rows) {
    if (row.status === 'ready') {
      lines.push({
        variantId: row.variantId,
        productSlug: row.variant.product_slug,
        imageUrl: row.variant.image_url,
        colour: row.variant.options.Colour ?? null,
        name: row.variant.product_name,
        options: describeOptions(row.variant),
        quantity: row.quantity,
        totalPaise: row.totalPaise,
      });
    }
  }
  return lines;
}

export function CheckoutForm({
  user,
  initialDetails,
  onDone,
}: CheckoutFormProps) {
  const { lines } = useCart();
  const { rows, hasFailed, retry } = useCartRows(lines, true);
  const [details, setDetails] = useState(initialDetails);
  const [errors, setErrors] = useState<CheckoutDetailErrors>({});
  const [message, setMessage] = useState<{
    text: string;
    variant: 'danger' | 'warning';
  } | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  // The state above changes only with the next render, too late for a double click.
  const isBusyRef = useRef(false);
  const messageRef = useRef<HTMLDivElement>(null);
  const delivery = usePincodeDelivery(details.pincode);

  useEffect(() => {
    // Load the script early, so that the payment window opens quickly.
    loadRazorpay().catch(() => undefined);
  }, []);

  useEffect(() => {
    // The message is at the top of the page and the button is at the bottom.
    if (message !== null) {
      messageRef.current?.focus();
    }
  }, [message]);

  const orderedLines = toOrderedLines(rows);
  const isLoading = rows.some((row) => row.status === 'loading');
  const subtotalPaise = getCartTotals(rows).subtotalPaise;
  const shippingPaise =
    delivery.state.status === 'ready'
      ? delivery.state.delivery.shipping_paise
      : null;

  let pincodeError = errors.pincode;
  if (
    delivery.state.status === 'ready' &&
    !delivery.state.delivery.is_serviceable
  ) {
    pincodeError = `We do not deliver to ${details.pincode} yet`;
  }

  function handleChange(changes: Partial<CheckoutDetails>) {
    setDetails({ ...details, ...changes });
    const remaining = { ...errors };
    for (const field of Object.keys(changes) as (keyof CheckoutDetails)[]) {
      delete remaining[field];
    }
    setErrors(remaining);
  }

  function handleProblem(problem: CheckoutProblem) {
    // The API made no order, or the one it made has ended.
    clearCheckoutAttempt();
    if (problem.code === 'NOT_DELIVERABLE') {
      setErrors({ pincode: `We do not deliver to ${details.pincode} yet` });
    } else if (
      problem.code === 'CHECKOUT_EXPIRED' ||
      problem.code === 'IDEMPOTENCY_KEY_REUSED'
    ) {
      setMessage({
        text: 'This checkout took too long and has ended. Please try again.',
        variant: 'warning',
      });
    } else {
      setMessage({ text: CART_CHANGED_MESSAGE, variant: 'warning' });
    }
    // Loads prices and stock again.
    refreshBrowserData();
  }

  function handleFailure(error: unknown) {
    const problem = getCheckoutProblem(error);
    if (problem !== null) {
      handleProblem(problem);
      return;
    }
    let text = getErrorMessage(error);
    if (error instanceof ApiError && error.status === 401) {
      text =
        'You have been signed out. Sign in again, or press Pay to continue as a guest.';
    } else if (error instanceof ApiError && error.status === 503) {
      text = 'We cannot take payments right now. Please try again later.';
    } else if (error instanceof ApiError && error.status === 502) {
      text =
        'The payment provider did not answer. You have not been charged. Please try again.';
    } else if (!(error instanceof ApiError)) {
      text =
        'We could not open the payment window. You have not been charged. Check your connection and try again.';
    }
    setMessage({ text, variant: 'danger' });
  }

  /** Returns the confirmation page, or null when the shopper closed the payment window. */
  async function pay(request: CheckoutRequest): Promise<string | null> {
    // Without the script nobody could pay, so do not create an order yet.
    await loadRazorpay();

    const fingerprint = JSON.stringify([user?.id ?? null, request]);
    let attempt = getCheckoutAttempt();
    if (attempt !== null && attempt.fingerprint !== fingerprint) {
      const paidOrderPath = await releaseCheckout(attempt);
      if (paidOrderPath !== null) {
        return paidOrderPath;
      }
      attempt = null;
    }
    // After a lost answer the former key is used again, and finds the order it made.
    const currentAttempt: CheckoutAttempt = attempt ?? {
      key: createCheckoutKey(),
      fingerprint,
      email: request.email,
      address: request.shipping_address,
      lines: orderedLines,
    };
    saveCheckoutAttempt(currentAttempt);

    const order = await startCheckout(
      currentAttempt.key,
      request,
      user !== null,
    );
    if (order.status !== 'PENDING_PAYMENT') {
      return finishCheckout(currentAttempt, order.order_id);
    }

    const result = await openRazorpay(order, {
      name: request.shipping_address.full_name,
      email: request.email,
      phone: request.phone,
    });
    if (result === 'paid') {
      return finishCheckout(currentAttempt, order.order_id);
    }
    return releaseCheckout(currentAttempt);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusyRef.current || isLoading || orderedLines.length === 0) {
      return;
    }
    const form = event.currentTarget;
    const cleaned = cleanDetails(details);
    const newErrors = getDetailErrors(cleaned);
    setErrors(newErrors);
    setMessage(null);
    if (Object.keys(newErrors).length > 0 || pincodeError !== undefined) {
      focusFirstError(form);
      return;
    }
    if (shippingPaise === null) {
      if (delivery.state.status === 'failed') {
        delivery.retry();
      }
      setMessage({
        text: 'We are still checking delivery to your pincode. Please try again in a moment.',
        variant: 'warning',
      });
      return;
    }

    isBusyRef.current = true;
    setIsPaying(true);
    deliveryPincodeStore.set(cleaned.pincode);
    try {
      const orderPath = await pay({
        items: orderedLines.map((line) => ({
          variant_id: line.variantId,
          quantity: line.quantity,
        })),
        email: cleaned.email,
        phone: cleaned.phone,
        shipping_address: {
          full_name: cleaned.fullName,
          line1: cleaned.line1,
          line2: cleaned.line2,
          city: cleaned.city,
          state: cleaned.state,
          pincode: cleaned.pincode,
        },
        expected_total_paise: subtotalPaise + shippingPaise,
      });
      if (orderPath !== null) {
        onDone(orderPath);
        return;
      }
      setMessage({
        text: 'The payment was not completed. Your cart is still here, so you can try again.',
        variant: 'warning',
      });
    } catch (error) {
      handleFailure(error);
    }
    isBusyRef.current = false;
    setIsPaying(false);
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      {message !== null && (
        <Alert
          ref={messageRef}
          role="alert"
          tabIndex={-1}
          variant={message.variant}
          className="mb-5"
        >
          {message.text}
        </Alert>
      )}
      <div className="grid grid-cols-1 items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-7">
          <ContactFields
            details={details}
            errors={errors}
            isGuest={user === null}
            onChange={handleChange}
          />
          <AddressFields
            details={details}
            errors={{ ...errors, pincode: pincodeError }}
            delivery={delivery.state}
            onChange={handleChange}
          />
        </div>
        <OrderSummary
          rows={rows}
          lines={orderedLines}
          shippingPaise={shippingPaise}
          hasFailed={hasFailed}
          isLoading={isLoading}
          isPaying={isPaying}
          onRetry={retry}
        />
      </div>
    </form>
  );
}
