// Stands in for Razorpay on your computer, so that you can try the whole checkout without an
// account there. Start it with `pnpm dev:payments`. The README says which settings it needs.
//
// It has the few API calls that apps/api uses, a payment window, and signed webhooks. The API
// checks the signature as it does for the real Razorpay, so nothing in the shop is skipped.
// Orders are kept in memory and are gone after a restart.
import { createHmac, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

const PORT = 8100;
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET ?? '';

const orders = new Map();
const payments = new Map();

function createId(prefix) {
  return `${prefix}_${randomBytes(7).toString('hex')}`;
}

async function sendWebhook(event, payment) {
  const body = JSON.stringify({
    event,
    payload: { payment: { entity: payment } },
  });
  const signature = createHmac('sha256', WEBHOOK_SECRET)
    .update(body)
    .digest('hex');
  try {
    const response = await fetch(`${API_URL}/payments/razorpay/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Razorpay-Signature': signature,
      },
      body,
    });
    console.log(
      `${event} for ${payment.order_id}: the API answered ${response.status}`,
    );
  } catch (error) {
    console.error(
      `${event} for ${payment.order_id}: the API is not running`,
      error,
    );
  }
}

function createOrder(body) {
  for (const saved of orders.values()) {
    if (saved.receipt === body.receipt) {
      return [400, { error: { description: 'Duplicate receipt' } }];
    }
  }
  const order = {
    id: createId('order'),
    amount: body.amount,
    currency: body.currency,
    receipt: body.receipt,
  };
  orders.set(order.id, order);
  return [200, order];
}

/** Called by the payment window below, not by the shop. */
function pay(body) {
  const order = orders.get(body.order_id);
  if (order === undefined) {
    return [404, { error: { description: 'Unknown order' } }];
  }
  const payment = {
    id: createId('pay'),
    order_id: order.id,
    amount: order.amount,
    currency: order.currency,
    status: body.succeeds ? 'captured' : 'failed',
    method: 'upi',
    amount_refunded: 0,
    error_description: body.succeeds ? null : 'Payment was declined',
  };
  payments.set(payment.id, payment);
  // The real webhook also arrives a moment after the window has closed.
  setTimeout(
    () =>
      void sendWebhook(
        body.succeeds ? 'payment.captured' : 'payment.failed',
        payment,
      ),
    1500,
  );
  return [
    200,
    { razorpay_payment_id: payment.id, razorpay_order_id: order.id },
  ];
}

function refund(paymentId, body) {
  const payment = payments.get(paymentId);
  if (payment === undefined) {
    return [404, { error: { description: 'Unknown payment' } }];
  }
  payment.amount_refunded += body.amount;
  setTimeout(() => void sendWebhook('refund.processed', payment), 500);
  return [200, { id: createId('rfnd') }];
}

function findAnswer(method, url, body) {
  const path = url.pathname;
  const orderPayments = /^\/v1\/orders\/([^/]+)\/payments$/.exec(path);
  const onePayment = /^\/v1\/payments\/([^/]+)$/.exec(path);
  const paymentRefund = /^\/v1\/payments\/([^/]+)\/refund$/.exec(path);

  if (method === 'POST' && path === '/v1/orders') {
    return createOrder(body);
  }
  if (method === 'GET' && path === '/v1/orders') {
    const receipt = url.searchParams.get('receipt');
    return [
      200,
      {
        items: [...orders.values()].filter(
          (order) => order.receipt === receipt,
        ),
      },
    ];
  }
  if (method === 'GET' && orderPayments !== null) {
    const items = [...payments.values()].filter(
      (item) => item.order_id === orderPayments[1],
    );
    return [200, { items }];
  }
  if (method === 'GET' && onePayment !== null && payments.has(onePayment[1])) {
    return [200, payments.get(onePayment[1])];
  }
  if (method === 'POST' && paymentRefund !== null) {
    return refund(paymentRefund[1], body);
  }
  if (method === 'POST' && path === '/pay') {
    return pay(body);
  }
  return [404, { error: { description: 'Not part of the simulator' } }];
}

/** Runs in the shopper's browser, in place of Razorpay's checkout.js. */
function browserScript(simulatorUrl) {
  window.Razorpay = class {
    constructor(options) {
      this.options = options;
    }

    open() {
      const { options } = this;
      const dialog = document.createElement('dialog');
      dialog.setAttribute('aria-label', 'Payment simulator');
      dialog.style.cssText =
        'margin:auto;padding:24px;width:min(360px,90vw);border:0;border-radius:12px;background:#fff;color:#111;font:16px/1.5 sans-serif';
      const text = document.createElement('p');
      text.textContent = `Payment simulator. ${options.description}, ₹${(options.amount / 100).toFixed(2)}. No real money moves.`;
      const message = document.createElement('p');
      message.setAttribute('role', 'alert');
      message.style.color = '#b00020';
      dialog.append(text, message);

      const close = () => {
        dialog.close();
        dialog.remove();
      };
      const addButton = (label, onClick) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.style.cssText =
          'display:block;width:100%;min-height:44px;margin-top:12px;border:1px solid #555;border-radius:8px;background:#fff;color:#111;font:inherit;cursor:pointer';
        button.addEventListener('click', onClick);
        dialog.append(button);
      };
      const sendPayment = async (succeeds) => {
        const response = await fetch(`${simulatorUrl}/pay`, {
          method: 'POST',
          body: JSON.stringify({ order_id: options.order_id, succeeds }),
        });
        return response.json();
      };

      addButton('Pay', async () => {
        const result = await sendPayment(true);
        close();
        options.handler(result);
      });
      addButton('Let the payment fail', async () => {
        await sendPayment(false);
        message.textContent = 'Payment failed. Try again or close this window.';
      });
      addButton('Close without paying', () => {
        close();
        options.modal.ondismiss();
      });
      dialog.addEventListener('cancel', () => {
        dialog.remove();
        options.modal.ondismiss();
      });
      document.body.append(dialog);
      dialog.showModal();
    }
  };
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }
  return chunks.length === 0
    ? {}
    : JSON.parse(Buffer.concat(chunks).toString());
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://localhost:${PORT}`);
  if (url.pathname === '/checkout.js') {
    response.writeHead(200, { 'Content-Type': 'text/javascript' });
    response.end(`(${browserScript})(${JSON.stringify(url.origin)});`);
    return;
  }
  try {
    const [status, answer] = findAnswer(
      request.method,
      url,
      await readJson(request),
    );
    response.writeHead(status, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    });
    response.end(JSON.stringify(answer));
  } catch (error) {
    console.error('Unreadable request', error);
    response.writeHead(400).end();
  }
});

if (WEBHOOK_SECRET === '' || WEBHOOK_SECRET === 'replace_me') {
  console.error(
    'Set the payment simulator values in .env first. See the README.',
  );
  process.exit(1);
}
// Only this computer can reach it.
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Payment simulator on http://localhost:${PORT}`);
});
