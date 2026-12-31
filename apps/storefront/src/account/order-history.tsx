'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type {
  AccountOrder,
  AccountOrderList,
  OrderStatus,
} from '@eshop/shared-types';
import { formatPrice } from '@eshop/utils';
import { sendAsCustomer } from '../auth/auth-session';
import { getErrorMessage } from '../core/api-client';
import { useRefreshCount } from '../core/refresh';
import { Alert } from '../ui/alert';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Link } from '../ui/link';
import { OrderHistorySkeleton } from './account-skeletons';

const STATUS_LABELS: Record<
  OrderStatus,
  { label: string; variant: 'success' | 'warning' | 'danger' }
> = {
  PENDING_PAYMENT: { label: 'Waiting for payment', variant: 'warning' },
  PAID: { label: 'Paid', variant: 'success' },
  SHIPPED: { label: 'On its way', variant: 'success' },
  DELIVERED: { label: 'Delivered', variant: 'success' },
  CANCELLED: { label: 'Cancelled', variant: 'danger' },
  REFUNDED: { label: 'Refunded', variant: 'warning' },
};

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' });

function fetchOrders(page: number): Promise<AccountOrderList> {
  return sendAsCustomer<AccountOrderList>(
    'GET',
    `/account/orders?page=${page}`,
  );
}

export function OrderHistory() {
  const refreshCount = useRefreshCount();
  const [orders, setOrders] = useState<AccountOrder[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasFailed, setHasFailed] = useState(false);
  // Goes up when the shopper asks to try again.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    async function loadNewest() {
      try {
        const result = await fetchOrders(1);
        if (isCurrent) {
          setOrders(result.items);
          setTotal(result.total);
          setPage(1);
          setHasFailed(false);
        }
      } catch {
        if (isCurrent) {
          setHasFailed(true);
        }
      }
    }

    void loadNewest();
    return () => {
      isCurrent = false;
    };
  }, [refreshCount, attempt]);

  async function handleShowOlder() {
    try {
      const result = await fetchOrders(page + 1);
      const shown = orders ?? [];
      // A new order moves the pages along, so one can arrive twice.
      const shownIds = new Set(shown.map((order) => order.id));
      setOrders([
        ...shown,
        ...result.items.filter((order) => !shownIds.has(order.id)),
      ]);
      setTotal(result.total);
      setPage(page + 1);
    } catch (error) {
      toast(getErrorMessage(error));
    }
  }

  if (hasFailed) {
    return (
      <Alert
        role="alert"
        variant="danger"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        We could not load your orders.
        <Button variant="outline" onClick={() => setAttempt(attempt + 1)}>
          Try again
        </Button>
      </Alert>
    );
  }
  if (orders === null) {
    return <OrderHistorySkeleton />;
  }
  if (orders.length === 0) {
    return (
      <Card className="py-8 text-center sm:py-10">
        <p className="font-medium">No orders yet</p>
        <p className="mt-1 text-foreground-muted">
          What you order while signed in shows up here.
        </p>
        <Button asChild className="mt-4">
          <Link href="/products">Start shopping</Link>
        </Button>
      </Card>
    );
  }

  return (
    <>
      <ul className="divide-y divide-border border-y border-border">
        {orders.map((order) => (
          <OrderRow key={order.id} order={order} />
        ))}
      </ul>
      {orders.length < total && (
        <Button variant="outline" className="mt-4" onClick={handleShowOlder}>
          Show older orders
        </Button>
      )}
    </>
  );
}

function OrderRow({ order }: { order: AccountOrder }) {
  const status = STATUS_LABELS[order.status];
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="price font-sans text-base font-semibold">
          Order {order.order_number}
        </h3>
        <Badge variant={status.variant}>{status.label}</Badge>
        <span className="price ml-auto font-semibold">
          {formatPrice(order.total_paise)}
        </span>
      </div>
      <p className="text-sm text-foreground-muted">
        {dateFormat.format(new Date(order.created_at))}
      </p>
      <ul className="mt-2">
        {order.items.map((item) => (
          <li key={item.id}>
            {item.product_name}{' '}
            <span className="text-foreground-muted">
              {item.variant_name}, quantity {item.quantity}
            </span>
          </li>
        ))}
      </ul>
    </li>
  );
}
