'use client';

import { useState, type FormEvent } from 'react';
import type { ForgotPasswordRequest } from '@eshop/shared-types';
import { getErrorMessage, sendRequest } from '../core/api-client';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { TextField } from '../ui/text-field';
import { focusFirstError, getEmailError } from './validation';

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string>();
  const [failure, setFailure] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) {
      return;
    }
    const error = getEmailError(email);
    setEmailError(error);
    setFailure(null);
    setSentTo(null);
    if (error !== undefined) {
      focusFirstError(event.currentTarget);
      return;
    }

    setIsSending(true);
    try {
      const body: ForgotPasswordRequest = { email: email.trim() };
      await sendRequest<null>('/auth/password/forgot', {
        method: 'POST',
        body,
      });
      setSentTo(body.email);
    } catch (error) {
      setFailure(getErrorMessage(error));
    }
    setIsSending(false);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {failure !== null && (
        <Alert role="alert" variant="danger">
          {failure}
        </Alert>
      )}
      <div role="status">
        {sentTo !== null && (
          <Alert variant="success">
            If {sentTo} has an account, a link is on its way. It works for 1
            hour. Check your spam folder if you do not see it.
          </Alert>
        )}
      </div>
      <TextField
        label="Email address"
        type="email"
        name="email"
        autoComplete="username"
        value={email}
        error={emailError}
        onChange={(event) => setEmail(event.target.value)}
      />
      <Button
        type="submit"
        size="large"
        className="w-full"
        aria-disabled={isSending}
      >
        {isSending ? 'Sending…' : 'Email me a link'}
      </Button>
      <p className="text-center">
        <Button asChild variant="link" size="text">
          <Link href="/sign-in">Back to sign in</Link>
        </Button>
      </p>
    </form>
  );
}
