import type { CheckoutResponse } from '@eshop/shared-types';

// Changed only for tools/razorpay-simulator.mjs, on a developer's computer.
const SCRIPT_URL =
  process.env.NEXT_PUBLIC_RAZORPAY_CHECKOUT_URL ||
  'https://checkout.razorpay.com/v1/checkout.js';

// Close the payment window a little before the API cancels the order.
const EXPIRY_MARGIN_SECONDS = 60;

/** The options we use. Reference: https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/ */
interface RazorpayOptions {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color?: string };
  /** Seconds. */
  timeout: number;
  handler: () => void;
  modal: { confirm_close: boolean; ondismiss: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

let runningLoad: Promise<void> | null = null;

/** Loads Razorpay's script once. A failed load can be repeated. */
export function loadRazorpay(): Promise<void> {
  if (window.Razorpay !== undefined) {
    return Promise.resolve();
  }
  if (runningLoad === null) {
    runningLoad = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        script.remove();
        runningLoad = null;
        reject(new Error('Could not load Razorpay'));
      };
      document.head.append(script);
    });
  }
  return runningLoad;
}

export interface PayerDetails {
  name: string;
  email: string;
  phone: string;
}

/**
 * Opens Razorpay's payment window. "paid" means that Razorpay told this browser so. It is not
 * proof: the order becomes PAID only when the API gets the signed webhook.
 */
export async function openRazorpay(
  order: CheckoutResponse,
  payer: PayerDetails,
): Promise<'paid' | 'closed'> {
  await loadRazorpay();
  const Razorpay = window.Razorpay;
  if (Razorpay === undefined) {
    throw new Error('The Razorpay script did not start');
  }

  const secondsLeft = Math.floor(
    (new Date(order.expires_at).getTime() - Date.now()) / 1000,
  );
  // The colour of our buttons, which changes with the festivals.
  const brandColour = getComputedStyle(document.documentElement)
    .getPropertyValue('--es-primary')
    .trim();

  return new Promise((resolve) => {
    const payment = new Razorpay({
      key: order.razorpay_key_id,
      order_id: order.razorpay_order_id,
      amount: order.amount_paise,
      currency: order.currency,
      name: 'eShop',
      description: `Order ${order.order_number}`,
      prefill: {
        name: payer.name,
        email: payer.email,
        contact: payer.phone.startsWith('+')
          ? payer.phone
          : `+91${payer.phone}`,
      },
      theme: /^#[0-9a-f]{6}$/i.test(brandColour) ? { color: brandColour } : {},
      timeout: Math.max(secondsLeft - EXPIRY_MARGIN_SECONDS, 60),
      handler: () => resolve('paid'),
      modal: {
        // Someone may be approving the payment in a UPI app at this moment.
        confirm_close: true,
        ondismiss: () => resolve('closed'),
      },
    });
    payment.open();
  });
}
