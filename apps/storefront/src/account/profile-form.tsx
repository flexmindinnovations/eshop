'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { AccountUser, ProfileInput } from '@eshop/shared-types';
import { sendAsCustomer, setSignedInUser } from '../auth/auth-session';
import { focusFirstError, getRequiredError } from '../auth/validation';
import { getErrorMessage } from '../core/api-client';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { TextField } from '../ui/text-field';

/** Indian numbers are often typed with spaces, dashes or a leading 0. */
export function normalizePhone(text: string): string {
  return text.replace(/[\s-]/g, '').replace(/^0/, '');
}

function getPhoneError(phone: string): string | undefined {
  return phone === '' || /^(\+91)?[6-9][0-9]{9}$/.test(phone)
    ? undefined
    : 'Enter a 10-digit mobile number, such as 98765 43210';
}

export function ProfileForm({ user }: { user: AccountUser }) {
  const [fullName, setFullName] = useState(user.full_name);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string }>(
    {},
  );
  const [failure, setFailure] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) {
      return;
    }
    const normalizedPhone = normalizePhone(phone);
    const newErrors = {
      fullName: getRequiredError(fullName, 'Enter your name'),
      phone: getPhoneError(normalizedPhone),
    };
    setErrors(newErrors);
    setFailure(null);
    if (newErrors.fullName !== undefined || newErrors.phone !== undefined) {
      focusFirstError(event.currentTarget);
      return;
    }

    setIsSending(true);
    try {
      const body: ProfileInput = {
        full_name: fullName.trim(),
        phone: normalizedPhone === '' ? null : normalizedPhone,
      };
      setSignedInUser(
        await sendAsCustomer<AccountUser>('PUT', '/account/profile', body),
      );
      toast('Your details are saved');
    } catch (error) {
      setFailure(getErrorMessage(error));
    }
    setIsSending(false);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-3">
      {failure !== null && (
        <Alert role="alert" variant="danger">
          {failure}
        </Alert>
      )}
      <dl>
        <dt className="text-sm font-medium">Email address</dt>
        <dd className="break-words text-foreground-muted">{user.email}</dd>
      </dl>
      <TextField
        label="Full name"
        autoComplete="name"
        maxLength={200}
        value={fullName}
        error={errors.fullName}
        onChange={(event) => setFullName(event.target.value)}
      />
      <TextField
        label="Mobile number (optional)"
        type="tel"
        autoComplete="tel"
        className="price"
        value={phone}
        error={errors.phone}
        onChange={(event) => setPhone(event.target.value)}
      />
      <Button type="submit" aria-disabled={isSending}>
        {isSending ? 'Saving…' : 'Save details'}
      </Button>
    </form>
  );
}
