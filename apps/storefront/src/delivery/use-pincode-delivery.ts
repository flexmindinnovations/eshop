'use client';

import { useEffect, useState } from 'react';
import type { PincodeDelivery } from '@eshop/shared-types';
import { getJson } from '../core/api-client';
import { isPincode } from './delivery-pincode';

export type DeliveryState =
  /** The pincode is not complete yet. */
  | { status: 'none' }
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; delivery: PincodeDelivery };

/** Whether, when and for how much we deliver to a pincode, while the shopper types it. */
export function usePincodeDelivery(pincode: string): {
  state: DeliveryState;
  retry: () => void;
} {
  const [delivery, setDelivery] = useState<PincodeDelivery | null>(null);
  const [failedPincode, setFailedPincode] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isPincode(pincode)) {
      return;
    }
    const request = new AbortController();

    async function load() {
      try {
        setDelivery(
          await getJson<PincodeDelivery>(
            `/delivery/pincodes/${pincode}`,
            request.signal,
          ),
        );
        setFailedPincode('');
      } catch {
        if (!request.signal.aborted) {
          setFailedPincode(pincode);
        }
      }
    }

    void load();
    return () => request.abort();
  }, [pincode, attempt]);

  let state: DeliveryState = { status: 'loading' };
  if (!isPincode(pincode)) {
    state = { status: 'none' };
  } else if (delivery !== null && delivery.pincode === pincode) {
    state = { status: 'ready', delivery };
  } else if (failedPincode === pincode) {
    state = { status: 'failed' };
  }

  function retry() {
    setFailedPincode('');
    setAttempt(attempt + 1);
  }

  return { state, retry };
}
