import type { OrderStatus, PaymentStatus } from '@eshop/shared-types';
import type { FilterOption } from '../ui/list-filters';
import type { BadgeTone } from '../ui/status-badge';

interface StatusDisplay {
  label: string;
  tone: BadgeTone;
}

export const ORDER_STATUSES: Record<OrderStatus, StatusDisplay> = {
  PENDING_PAYMENT: { label: 'Awaiting payment', tone: 'warning' },
  PAID: { label: 'Paid, to ship', tone: 'info' },
  SHIPPED: { label: 'Shipped', tone: 'info' },
  DELIVERED: { label: 'Delivered', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  REFUNDED: { label: 'Refunded', tone: 'neutral' },
};

export const PAYMENT_STATUSES: Record<PaymentStatus, StatusDisplay> = {
  CREATED: { label: 'Started', tone: 'neutral' },
  AUTHORIZED: { label: 'Authorised', tone: 'info' },
  CAPTURED: { label: 'Captured', tone: 'success' },
  FAILED: { label: 'Failed', tone: 'danger' },
  REFUNDED: { label: 'Refunded', tone: 'neutral' },
};

export const ORDER_STATUS_OPTIONS: FilterOption[] = Object.entries(
  ORDER_STATUSES,
).map(([value, status]) => ({ value, label: status.label }));
