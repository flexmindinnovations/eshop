import type { Metadata } from 'next';
import { OrderStatusView } from '../../../../checkout/order-status-view';
import { PageTransition } from '../../../../ui/page-transition';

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
    <PageTransition>
      <div className="page-width py-section">
        <div className="mx-auto max-w-3xl">
          <OrderStatusView orderId={orderId} />
        </div>
      </div>
    </PageTransition>
  );
}
