'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { PincodeDelivery } from '@eshop/shared-types';
import { getJson } from '../core/api-client';
import { useBrowserStore } from '../core/browser-store';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { deliveryPincodeStore, isPincode } from './delivery-pincode';

/**
 * Asks for a pincode, remembers it for the whole shop, and shows how long delivery takes.
 */
export function PincodeCheck() {
  const inputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const savedPincode = useBrowserStore(deliveryPincodeStore);
  // Null until the shopper types, so the saved pincode shows first.
  const [typedText, setTypedText] = useState<string | null>(null);
  const [isInvalid, setIsInvalid] = useState(false);
  // Counts the submissions, so checking the same pincode again asks the API again.
  const [attempt, setAttempt] = useState(0);

  const text = typedText ?? savedPincode ?? '';

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!isPincode(text)) {
      setIsInvalid(true);
      inputRef.current?.focus();
      return;
    }
    deliveryPincodeStore.set(text);
    setTypedText(null);
    setAttempt(attempt + 1);
  }

  return (
    <div>
      <form noValidate onSubmit={handleSubmit}>
        <label htmlFor={inputId} className="mb-1 block text-sm">
          Pincode
        </label>
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            id={inputId}
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="560001"
            className="price max-w-48 min-w-0"
            value={text}
            aria-invalid={isInvalid}
            aria-describedby={isInvalid ? errorId : undefined}
            onChange={(event) => {
              setTypedText(event.target.value.replace(/\D/g, '').slice(0, 6));
              setIsInvalid(false);
            }}
          />
          <Button type="submit" variant="outline">
            Check
          </Button>
        </div>
        {isInvalid && (
          <Alert id={errorId} variant="danger" className="mt-3">
            Enter a 6-digit pincode, such as 560001.
          </Alert>
        )}
      </form>
      <div role="status">
        {/* While the shopper types another pincode, the old answer would mislead. */}
        {savedPincode !== null && text === savedPincode && (
          <DeliveryEstimate
            key={`${savedPincode}-${attempt}`}
            pincode={savedPincode}
          />
        )}
      </div>
    </div>
  );
}

type EstimateState =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; delivery: PincodeDelivery };

function DeliveryEstimate({ pincode }: { pincode: string }) {
  const [estimate, setEstimate] = useState<EstimateState>({
    status: 'loading',
  });

  useEffect(() => {
    const request = new AbortController();

    async function load() {
      try {
        const delivery = await getJson<PincodeDelivery>(
          `/delivery/pincodes/${pincode}`,
          { signal: request.signal },
        );
        setEstimate({ status: 'ready', delivery });
      } catch {
        if (!request.signal.aborted) {
          setEstimate({ status: 'failed' });
        }
      }
    }

    void load();
    return () => request.abort();
  }, [pincode]);

  if (estimate.status === 'loading') {
    return <p className="mt-3 py-2 text-sm text-foreground-muted">Checking…</p>;
  }
  if (estimate.status === 'failed') {
    return (
      <Alert variant="danger" className="mt-3">
        We could not check this pincode. Please try again.
      </Alert>
    );
  }

  const { delivery } = estimate;
  if (!delivery.is_serviceable) {
    return (
      <Alert variant="warning" className="mt-3">
        We do not deliver to {pincode} yet.
      </Alert>
    );
  }
  return (
    <Alert variant="success" className="mt-3">
      Delivery to {pincode} in {delivery.min_days} to {delivery.max_days}{' '}
      working days.
    </Alert>
  );
}
