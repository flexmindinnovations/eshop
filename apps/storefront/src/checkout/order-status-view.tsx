'use client';

import { CircleCheck, Clock, CircleX } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import type { OrderPaymentStatus } from '@eshop/shared-types';
import { formatPrice } from '@eshop/utils';
import { hasSignedInStore } from '../auth/auth-session';
import { ApiError } from '../core/api-client';
import { useBrowserStore } from '../core/browser-store';
import { useRefreshCount } from '../core/refresh';
import { useIsHydrated } from '../core/use-is-hydrated';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Link } from '../ui/link';
import { getPlacedOrder, type PlacedOrder } from './checkout-attempt';
import { fetchOrderStatus } from './checkout-api';
import { OrderedLines } from './ordered-lines';

// The webhook usually arrives within seconds. Then ask less often, and stop after a while.
const QUICK_CHECKS = 15;
const MAX_CHECKS = 40;
const QUICK_DELAY_MS = 2_000;
const SLOW_DELAY_MS = 10_000;

/** The page after paying. It waits until the API has the signed confirmation from Razorpay. */
export function OrderStatusView({ orderId }: { orderId: string }) {
  const isHydrated = useIsHydrated();
  const refreshCount = useRefreshCount();
  const [order, setOrder] = useState<OrderPaymentStatus | null>(null);
  const [failure, setFailure] = useState<'not-found' | 'unreachable' | null>(
    null,
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    let timer: number | undefined;
    let checkCount = 0;

    async function check() {
      let isWaiting: boolean;
      try {
        const answer = await fetchOrderStatus(orderId, request.signal);
        setOrder(answer);
        setFailure(null);
        isWaiting = answer.status === 'PENDING_PAYMENT';
      } catch (error) {
        if (request.signal.aborted) {
          return;
        }
        const isUnknown =
          error instanceof ApiError &&
          (error.status === 404 || error.status === 422);
        setFailure(isUnknown ? 'not-found' : 'unreachable');
        isWaiting = !isUnknown;
      }
      checkCount += 1;
      if (isWaiting && checkCount < MAX_CHECKS && !request.signal.aborted) {
        timer = window.setTimeout(
          () => void check(),
          checkCount < QUICK_CHECKS ? QUICK_DELAY_MS : SLOW_DELAY_MS,
        );
      }
    }

    void check();
    return () => {
      request.abort();
      window.clearTimeout(timer);
    };
  }, [orderId, refreshCount, attempt]);

  if (failure === 'not-found') {
    return (
      <StatusMessage
        icon={<CircleX aria-hidden="true" className="size-12 text-danger" />}
        title="We could not find this order"
      >
        <p>Check the link, or look in the email that we sent you.</p>
        <NextSteps />
      </StatusMessage>
    );
  }
  if (order === null) {
    return failure === 'unreachable' ? (
      <Alert
        role="alert"
        variant="danger"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        We could not load your order. If you paid, your payment is safe.
        <Button variant="outline" onClick={() => setAttempt(attempt + 1)}>
          Try again
        </Button>
      </Alert>
    ) : (
      <p role="status" className="py-12 text-center">
        Loading your order…
      </p>
    );
  }

  const placedOrder = isHydrated ? getPlacedOrder(orderId) : null;
  return (
    <>
      <div role="status">
        <OrderMessage order={order} placedOrder={placedOrder} />
      </div>
      {placedOrder !== null && order.status !== 'CANCELLED' && (
        <OrderDetails order={order} placedOrder={placedOrder} />
      )}
      <NextSteps />
    </>
  );
}

function OrderMessage({
  order,
  placedOrder,
}: {
  order: OrderPaymentStatus;
  placedOrder: PlacedOrder | null;
}) {
  switch (order.status) {
    case 'PENDING_PAYMENT':
      return (
        <StatusMessage
          icon={<Clock aria-hidden="true" className="size-12" />}
          title="Confirming your payment"
        >
          <p>
            Order {order.order_number} is waiting for your bank. This page
            updates by itself, and we email you when it is confirmed. Please do
            not pay again.
          </p>
        </StatusMessage>
      );
    case 'CANCELLED':
      return (
        <StatusMessage
          icon={<CircleX aria-hidden="true" className="size-12 text-danger" />}
          title="This order was cancelled"
        >
          <p>
            If money for order {order.order_number} left your account, you get
            all of it back.
          </p>
        </StatusMessage>
      );
    case 'REFUNDED':
      return (
        <StatusMessage
          icon={<CircleX aria-hidden="true" className="size-12" />}
          title="This order was refunded"
        >
          <p>
            We sent back {formatPrice(order.total_paise)} for order{' '}
            {order.order_number}. Your bank may need a few days.
          </p>
        </StatusMessage>
      );
    default:
      // PAID, SHIPPED and DELIVERED
      return (
        <StatusMessage
          icon={
            <CircleCheck aria-hidden="true" className="size-12 text-success" />
          }
          title="Thank you for your order"
        >
          <p>
            Order <strong className="price">{order.order_number}</strong> is
            confirmed. We received {formatPrice(order.total_paise)}.
          </p>
          <p>
            {placedOrder === null
              ? 'We are sending you a confirmation by email.'
              : `We are sending a confirmation to ${placedOrder.email}.`}
          </p>
        </StatusMessage>
      );
  }
}

function StatusMessage({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 py-6 text-center break-words">
      {icon}
      <h1 className="text-4xl">{title}</h1>
      {children}
    </div>
  );
}

function OrderDetails({
  order,
  placedOrder,
}: {
  order: OrderPaymentStatus;
  placedOrder: PlacedOrder;
}) {
  const { address } = placedOrder;
  return (
    <Card className="grid gap-x-10 gap-y-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
      <section aria-labelledby="items-heading">
        <h2 id="items-heading" className="text-xl">
          Items
        </h2>
        <OrderedLines lines={placedOrder.lines} />
        <p className="price flex justify-between border-t border-border pt-3 font-semibold">
          <span>Total, including GST</span>
          <span>{formatPrice(order.total_paise)}</span>
        </p>
      </section>
      <section aria-labelledby="delivery-heading">
        <h2 id="delivery-heading" className="mb-2 text-xl">
          Delivery to
        </h2>
        <address className="break-words not-italic">
          {address.full_name}
          <br />
          {address.line1}
          {address.line2 && (
            <>
              <br />
              {address.line2}
            </>
          )}
          <br />
          {address.city} {address.pincode}
          <br />
          {address.state}
        </address>
      </section>
    </Card>
  );
}

function NextSteps() {
  const hasSignedIn = useBrowserStore(hasSignedInStore);
  return (
    <div className="mt-6 flex flex-wrap justify-center gap-3">
      <Button asChild size="large">
        <Link href="/products">Continue shopping</Link>
      </Button>
      {hasSignedIn && (
        <Button asChild variant="outline" size="large">
          <Link href="/account">See your orders</Link>
        </Button>
      )}
    </div>
  );
}
