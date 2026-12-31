import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import type { CartVariant, CheckoutResponse } from '@eshop/shared-types';
import { CartProvider } from '../cart/cart-provider';
import { cartStore } from '../cart/cart-storage';
import { deliveryPincodeStore } from '../delivery/delivery-pincode';
import {
  clearCheckoutAttempt,
  getCheckoutAttempt,
  getPlacedOrder,
} from './checkout-attempt';
import {
  cleanDetails,
  getDetailErrors,
  type CheckoutDetails,
} from './checkout-details';
import { CheckoutForm } from './checkout-form';

const kurta: CartVariant = {
  id: 'kurta',
  sku: 'KURTA',
  options: { Size: 'M' },
  price_paise: 129900,
  compare_at_price_paise: null,
  available_quantity: 4,
  product_slug: 'handloom-cotton-kurta',
  product_name: 'Handloom Cotton Kurta',
  brand: 'Tarini Weaves',
  category_slug: 'mens-clothing',
  image_url: null,
};
const details: CheckoutDetails = {
  email: 'asha@example.com',
  phone: '098765 43210',
  fullName: 'Asha Rao',
  line1: '12 MG Road',
  line2: '',
  city: 'Pune',
  state: 'Maharashtra',
  pincode: '411001',
};
const order: CheckoutResponse = {
  order_id: 'order-1',
  order_number: 100001,
  status: 'PENDING_PAYMENT',
  razorpay_key_id: 'rzp_test_key',
  razorpay_order_id: 'order_rzp',
  amount_paise: 134800,
  currency: 'INR',
  expires_at: new Date(Date.now() + 30 * 60_000).toISOString(),
};

interface SentRequest {
  path: string;
  key: string | undefined;
  body: unknown;
}

let sent: SentRequest[] = [];
/** Answers for POST /checkout, in order. The last one repeats. */
let checkoutAnswers: (() => Response)[] = [];

/** What the shopper does in the payment window. */
function stubRazorpay(action: 'pay' | 'close') {
  window.Razorpay = class {
    constructor(
      private options: {
        handler: () => void;
        modal: { ondismiss: () => void };
      },
    ) {}
    open() {
      if (action === 'pay') {
        this.options.handler();
      } else {
        this.options.modal.ondismiss();
      }
    }
  } as unknown as typeof window.Razorpay;
}

beforeEach(() => {
  sent = [];
  checkoutAnswers = [() => Response.json(order)];
  cartStore.set([{ variantId: 'kurta', quantity: 1 }]);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      const path = new URL(url).pathname;
      if (path.startsWith('/catalog/variants')) {
        return Response.json([kurta]);
      }
      if (path.startsWith('/delivery/pincodes/')) {
        return Response.json({
          pincode: path.split('/').at(-1),
          is_serviceable: true,
          min_days: 4,
          max_days: 6,
          shipping_paise: 4900,
        });
      }
      const headers = init.headers as Record<string, string>;
      sent.push({
        path,
        key: headers['Idempotency-Key'],
        body: init.body === undefined ? null : JSON.parse(String(init.body)),
      });
      if (path === '/checkout/cancel') {
        return Response.json({ order_id: 'order-1', status: 'CANCELLED' });
      }
      const answer =
        checkoutAnswers.length > 1
          ? checkoutAnswers.shift()
          : checkoutAnswers[0];
      return answer?.();
    }),
  );
});

afterEach(() => {
  cleanup();
  cartStore.set([]);
  deliveryPincodeStore.set(null);
  clearCheckoutAttempt();
  delete window.Razorpay;
  vi.unstubAllGlobals();
});

async function renderAndPay(onDone = vi.fn()) {
  render(
    <CartProvider>
      <CheckoutForm user={null} initialDetails={details} onDone={onDone} />
    </CartProvider>,
  );
  // 1,299 for the kurta and 49 for delivery.
  fireEvent.click(await screen.findByRole('button', { name: /Pay ₹1,348/ }));
  return onDone;
}

describe('checkout details', () => {
  it('names every field that is missing or wrong', () => {
    const empty = cleanDetails({
      ...details,
      email: 'asha',
      phone: '12345',
      fullName: ' ',
      line1: '',
      city: '',
      state: '',
      pincode: '0411',
    });
    expect(Object.keys(getDetailErrors(empty)).sort()).toEqual([
      'city',
      'email',
      'fullName',
      'line1',
      'phone',
      'pincode',
      'state',
    ]);
    expect(getDetailErrors(cleanDetails(details))).toEqual({});
  });
});

describe('CheckoutForm', () => {
  it('orders the cart, then empties it and opens the confirmation', async () => {
    stubRazorpay('pay');
    const onDone = await renderAndPay();

    await waitFor(() =>
      expect(onDone).toHaveBeenCalledWith('/checkout/orders/order-1'),
    );
    expect(sent).toHaveLength(1);
    expect(sent[0].body).toMatchObject({
      items: [{ variant_id: 'kurta', quantity: 1 }],
      phone: '9876543210',
      expected_total_paise: 134800,
    });
    expect(cartStore.get()).toEqual([]);
    expect(getPlacedOrder('order-1')?.address.city).toBe('Pune');
    expect(getCheckoutAttempt()).toBeNull();
  });

  it('releases the order and keeps the cart when the window is closed', async () => {
    stubRazorpay('close');
    const onDone = await renderAndPay();

    expect(await screen.findByText(/payment was not completed/)).toBeTruthy();
    expect(sent.map((request) => request.path)).toEqual([
      '/checkout',
      '/checkout/cancel',
    ]);
    expect(sent[1].key).toBe(sent[0].key);
    expect(cartStore.get()).toHaveLength(1);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('uses the same key again after a lost answer', async () => {
    stubRazorpay('pay');
    checkoutAnswers = [
      () => {
        throw new TypeError('connection lost');
      },
      () => Response.json(order),
    ];
    const onDone = await renderAndPay();
    expect(await screen.findByText(/have not been charged/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Pay ₹1,348/ }));

    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(sent.map((request) => request.path)).toEqual([
      '/checkout',
      '/checkout',
    ]);
    expect(sent[1].key).toBe(sent[0].key);
  });

  it('explains when the stock changed, and starts afresh', async () => {
    stubRazorpay('pay');
    checkoutAnswers = [
      () =>
        Response.json(
          {
            detail: {
              code: 'OUT_OF_STOCK',
              message: 'Some items do not have enough stock',
              variant_ids: ['kurta'],
            },
          },
          { status: 409 },
        ),
    ];
    await renderAndPay();

    expect(
      await screen.findByText(/Prices or stock changed while you were here/),
    ).toBeTruthy();
    expect(getCheckoutAttempt()).toBeNull();
  });

  it('marks the missing fields without calling the API', async () => {
    render(
      <CartProvider>
        <CheckoutForm
          user={null}
          initialDetails={{ ...details, email: '' }}
          onDone={vi.fn()}
        />
      </CartProvider>,
    );
    fireEvent.click(await screen.findByRole('button', { name: /Pay ₹1,348/ }));

    const email = screen.getByLabelText('Email address');
    expect(email.getAttribute('aria-invalid')).toBe('true');
    await waitFor(() => expect(document.activeElement).toBe(email));
    expect(sent).toEqual([]);
  });
});
