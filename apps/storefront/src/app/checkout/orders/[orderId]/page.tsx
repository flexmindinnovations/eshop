import type { Metadata } from 'next';
import { OrderStatusView } from '../../../../checkout/order-status-view';

export const metadata: Metadata = {
  title: 'Your order',
  robots: { index: false },
};

export default async function OrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  return (
    <div className="page-width py-section">
      <div className="mx-auto max-w-3xl">
        <OrderStatusView orderId={orderId} />
      </div>
    </div>
  );
}
