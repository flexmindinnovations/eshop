'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AccountUser, DeliveryDetails } from '@eshop/shared-types';
import { sendAsCustomer, useAuth } from '../auth/auth-session';
import { EmptyCart } from '../cart/cart-messages';
import { useCart } from '../cart/cart-provider';
import { deliveryPincodeStore } from '../delivery/delivery-pincode';
import { Card } from '../ui/card';
import { getCheckoutAttempt } from './checkout-attempt';
import { getInitialDetails, type CheckoutDetails } from './checkout-details';
import { CheckoutForm } from './checkout-form';
import { CheckoutSkeleton } from './checkout-skeletons';
import { releaseCheckout } from './finish-checkout';

async function loadLastOrder(): Promise<DeliveryDetails | null> {
  try {
    return await sendAsCustomer<DeliveryDetails | null>(
      'GET',
      '/account/delivery-details',
    );
  } catch {
    // It only saves typing, so go on without it.
    return null;
  }
}

async function releaseFormerCheckout(): Promise<string | null> {
  const attempt = getCheckoutAttempt();
  if (attempt === null) {
    return null;
  }
  try {
    return await releaseCheckout(attempt);
  } catch {
    // The form tries again before it starts the next order.
    return null;
  }
}

/** Gets everything ready, then shows the form. */
export function CheckoutView() {
  const router = useRouter();
  const auth = useAuth();
  const { lines } = useCart();
  // Null until the form can be shown.
  const [initialDetails, setInitialDetails] = useState<CheckoutDetails | null>(
    null,
  );
  const [isLeaving, setIsLeaving] = useState(false);

  const isAuthKnown = auth.status !== 'loading';
  const user: AccountUser | null =
    auth.status === 'signed-in' ? auth.user : null;

  useEffect(() => {
    if (!isAuthKnown || initialDetails !== null) {
      return;
    }
    let isCurrent = true;

    async function prepare() {
      const [paidOrderPath, lastOrder] = await Promise.all([
        releaseFormerCheckout(),
        user === null ? null : loadLastOrder(),
      ]);
      if (!isCurrent) {
        return;
      }
      if (paidOrderPath !== null) {
        setIsLeaving(true);
        router.replace(paidOrderPath);
        return;
      }
      setInitialDetails(
        getInitialDetails(user, lastOrder, deliveryPincodeStore.get()),
      );
    }

    void prepare();
    return () => {
      isCurrent = false;
    };
  }, [isAuthKnown, initialDetails, user, router]);

  function handleDone(orderPath: string) {
    setIsLeaving(true);
    router.replace(orderPath);
  }

  if (isLeaving) {
    return (
      <p role="status" className="py-12 text-center">
        Opening your order…
      </p>
    );
  }
  if (initialDetails === null) {
    return <CheckoutSkeleton />;
  }
  if (lines.length === 0) {
    return (
      <Card>
        <EmptyCart />
      </Card>
    );
  }
  return (
    <CheckoutForm
      user={user}
      initialDetails={initialDetails}
      onDone={handleDone}
    />
  );
}
