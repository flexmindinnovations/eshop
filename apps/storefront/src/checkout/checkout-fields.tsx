import type { DeliveryState } from '../delivery/use-pincode-delivery';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { SelectField } from '../ui/select-field';
import { TextField } from '../ui/text-field';
import {
  INDIAN_STATES,
  type CheckoutDetailErrors,
  type CheckoutDetails,
} from './checkout-details';

interface FieldsProps {
  details: CheckoutDetails;
  errors: CheckoutDetailErrors;
  onChange: (changes: Partial<CheckoutDetails>) => void;
}

export function ContactFields({
  details,
  errors,
  isGuest,
  onChange,
}: FieldsProps & { isGuest: boolean }) {
  return (
    <section aria-labelledby="contact-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="contact-heading" className="text-xl">
          Contact
        </h2>
        {isGuest && (
          <p className="text-sm text-foreground-muted">
            Have an account?
            <Button asChild variant="link" size="text">
              <Link href="/sign-in?returnTo=%2Fcheckout">Sign in</Link>
            </Button>
          </p>
        )}
      </div>
      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
        <TextField
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          maxLength={254}
          hint="For your order confirmation"
          value={details.email}
          error={errors.email}
          onChange={(event) => onChange({ email: event.target.value })}
        />
        <TextField
          label="Mobile number"
          type="tel"
          name="phone"
          autoComplete="tel"
          className="price"
          hint="The courier calls this number"
          value={details.phone}
          error={errors.phone}
          onChange={(event) => onChange({ phone: event.target.value })}
        />
      </div>
    </section>
  );
}

export function AddressFields({
  details,
  errors,
  delivery,
  onChange,
}: FieldsProps & { delivery: DeliveryState }) {
  return (
    <section aria-labelledby="address-heading">
      <h2 id="address-heading" className="mb-3 text-xl">
        Delivery address
      </h2>
      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <TextField
            label="Full name"
            name="name"
            autoComplete="name"
            maxLength={200}
            value={details.fullName}
            error={errors.fullName}
            onChange={(event) => onChange({ fullName: event.target.value })}
          />
        </div>
        <div className="sm:col-span-2">
          <TextField
            label="House number and street"
            name="address-line1"
            autoComplete="address-line1"
            maxLength={200}
            value={details.line1}
            error={errors.line1}
            onChange={(event) => onChange({ line1: event.target.value })}
          />
        </div>
        <div className="sm:col-span-2">
          <TextField
            label="Area or landmark (optional)"
            name="address-line2"
            autoComplete="address-line2"
            maxLength={200}
            value={details.line2}
            onChange={(event) => onChange({ line2: event.target.value })}
          />
        </div>
        <div>
          <TextField
            label="Pincode"
            name="postal-code"
            autoComplete="postal-code"
            inputMode="numeric"
            className="price"
            value={details.pincode}
            error={errors.pincode}
            onChange={(event) =>
              onChange({
                pincode: event.target.value.replace(/\D/g, '').slice(0, 6),
              })
            }
          />
          <p role="status" className="mt-1 text-sm text-foreground-muted">
            {describeDelivery(delivery)}
          </p>
        </div>
        <TextField
          label="City or town"
          name="city"
          autoComplete="address-level2"
          maxLength={200}
          value={details.city}
          error={errors.city}
          onChange={(event) => onChange({ city: event.target.value })}
        />
        <SelectField
          label="State"
          name="state"
          autoComplete="address-level1"
          placeholder="Choose a state"
          options={INDIAN_STATES}
          value={details.state}
          error={errors.state}
          onChange={(state) => onChange({ state })}
        />
      </div>
    </section>
  );
}

function describeDelivery(delivery: DeliveryState): string {
  if (delivery.status === 'loading') {
    return 'Checking delivery…';
  }
  if (delivery.status === 'failed') {
    return 'We could not check delivery to this pincode.';
  }
  if (delivery.status === 'ready' && delivery.delivery.is_serviceable) {
    return `Arrives in ${delivery.delivery.min_days} to ${delivery.delivery.max_days} working days`;
  }
  return '';
}
