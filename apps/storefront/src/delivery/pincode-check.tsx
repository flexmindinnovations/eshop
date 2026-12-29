'use client';

import { Truck } from 'lucide-react';
import { useId, useRef, useState, type FormEvent } from 'react';
import type { PincodeDelivery } from '@eshop/shared-types';
import { getJson } from '../core/api-client';
import { secondaryButton } from '../ui/button-styles';

type CheckState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'invalid' }
  | { status: 'failed' }
  | { status: 'done'; delivery: PincodeDelivery };

// Indian pincodes have six digits and never start with 0.
const PINCODE_PATTERN = /^[1-9][0-9]{5}$/;

export function PincodeCheck() {
  const inputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  const [pincode, setPincode] = useState('');
  const [check, setCheck] = useState<CheckState>({ status: 'idle' });

  function handleChange(text: string) {
    // The answer belongs to the old pincode, so drop it, even if it is still loading.
    requestRef.current?.abort();
    setPincode(text.replace(/\D/g, '').slice(0, 6));
    setCheck({ status: 'idle' });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!PINCODE_PATTERN.test(pincode)) {
      setCheck({ status: 'invalid' });
      inputRef.current?.focus();
      return;
    }

    requestRef.current?.abort();
    const request = new AbortController();
    requestRef.current = request;
    setCheck({ status: 'checking' });

    try {
      const delivery = await getJson<PincodeDelivery>(
        `/delivery/pincodes/${pincode}`,
        request.signal,
      );
      setCheck({ status: 'done', delivery });
    } catch {
      if (!request.signal.aborted) {
        setCheck({ status: 'failed' });
      }
    }
  }

  const isInvalid = check.status === 'invalid';

  return (
    <section
      aria-labelledby={`${inputId}-heading`}
      className="rounded-2xl border border-border bg-surface-raised p-5"
    >
      <h2
        id={`${inputId}-heading`}
        className="mb-3 flex items-center gap-2 text-lg font-semibold"
      >
        <Truck aria-hidden="true" className="size-5" />
        Check delivery
      </h2>
      <form noValidate onSubmit={handleSubmit}>
        <label htmlFor={inputId} className="mb-1 block text-sm">
          Pincode
        </label>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            className="price tap-target w-full max-w-48 rounded-xl border border-border-strong bg-surface-raised px-3"
            value={pincode}
            aria-invalid={isInvalid}
            aria-describedby={isInvalid ? errorId : undefined}
            onChange={(event) => handleChange(event.target.value)}
          />
          <button type="submit" className={secondaryButton}>
            Check
          </button>
        </div>
        {isInvalid && (
          <p
            id={errorId}
            className="mt-3 rounded-lg bg-danger-subtle px-3 py-2 text-sm text-danger"
          >
            Enter a 6-digit pincode, such as 560001.
          </p>
        )}
      </form>
      <div role="status" className="text-sm">
        <PincodeResult check={check} />
      </div>
    </section>
  );
}

function PincodeResult({ check }: { check: CheckState }) {
  const box = 'mt-3 rounded-lg px-3 py-2';

  if (check.status === 'checking') {
    return <p className="mt-3 text-foreground-muted">Checking…</p>;
  }
  if (check.status === 'failed') {
    return (
      <p className={`${box} bg-danger-subtle text-danger`}>
        We could not check this pincode. Please try again.
      </p>
    );
  }
  if (check.status !== 'done') {
    return null;
  }

  const { delivery } = check;
  if (!delivery.is_serviceable) {
    return (
      <p className={`${box} bg-warning-subtle text-warning`}>
        We do not deliver to {delivery.pincode} yet.
      </p>
    );
  }
  return (
    <p className={`${box} bg-success-subtle text-success`}>
      Delivery to {delivery.pincode} in {delivery.min_days} to{' '}
      {delivery.max_days} working days.
    </p>
  );
}
