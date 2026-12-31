'use client';

import { useState } from 'react';
import type { VerifyEmailRequest } from '@eshop/shared-types';
import { getErrorMessage, sendRequest } from '../core/api-client';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { loadSignIn } from './auth-session';
import { useLinkToken } from './link-token';

/** A button and not automatic, because some mail programs open every link to check it. */
export function VerifyEmail() {
  const token = useLinkToken();
  const [failure, setFailure] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isDone, setIsDone] = useState(false);

  async function handleConfirm() {
    if (isSending || token === null) {
      return;
    }
    setIsSending(true);
    setFailure(null);
    try {
      const body: VerifyEmailRequest = { token };
      await sendRequest<void>('/auth/email/verify', { method: 'POST', body });
      setIsDone(true);
      // The account page then shows the address as confirmed.
      void loadSignIn();
    } catch (error) {
      setFailure(getErrorMessage(error));
    }
    setIsSending(false);
  }

  if (isDone) {
    return (
      <div className="space-y-4">
        <Alert role="status" variant="success">
          Thank you. Your email address is confirmed.
        </Alert>
        <Button asChild size="large" className="w-full">
          <Link href="/products">Start shopping</Link>
        </Button>
      </div>
    );
  }

  if (token === '' || failure !== null) {
    return (
      <div className="space-y-4">
        <Alert role="alert" variant="danger">
          {failure ?? 'This link is not complete.'} You can send a new link from
          your account.
        </Alert>
        <Button asChild size="large" className="w-full">
          <Link href="/account">Go to your account</Link>
        </Button>
      </div>
    );
  }

  return (
    <Button
      size="large"
      className="w-full"
      aria-disabled={isSending}
      onClick={handleConfirm}
    >
      {isSending ? 'Confirming…' : 'Confirm my email address'}
    </Button>
  );
}
