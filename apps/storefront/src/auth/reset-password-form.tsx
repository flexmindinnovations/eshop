'use client';

import { useState, type FormEvent } from 'react';
import type { ResetPasswordRequest } from '@eshop/shared-types';
import { ApiError, getErrorMessage, sendRequest } from '../core/api-client';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { TextField } from '../ui/text-field';
import { forgetSignIn } from './auth-session';
import { useLinkToken } from './link-token';
import {
  focusFirstError,
  getNewPasswordError,
  PASSWORD_HINT,
} from './validation';

export function ResetPasswordForm() {
  const token = useLinkToken();
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string>();
  const [failure, setFailure] = useState<string | null>(null);
  const [isLinkUsed, setIsLinkUsed] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isDone, setIsDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending || token === null) {
      return;
    }
    const error = getNewPasswordError(password);
    setPasswordError(error);
    setFailure(null);
    if (error !== undefined) {
      focusFirstError(event.currentTarget);
      return;
    }

    setIsSending(true);
    try {
      const body: ResetPasswordRequest = { token, new_password: password };
      await sendRequest<void>('/auth/password/reset', { method: 'POST', body });
      // The API signed out every browser, this one too.
      forgetSignIn();
      setIsDone(true);
    } catch (error) {
      setIsLinkUsed(error instanceof ApiError && error.status === 404);
      setFailure(getErrorMessage(error));
    }
    setIsSending(false);
  }

  if (isDone) {
    return (
      <div className="space-y-4">
        <Alert role="status" variant="success">
          Your password is changed. We signed you out everywhere, so sign in
          with the new one.
        </Alert>
        <Button asChild size="large" className="w-full">
          <Link href="/sign-in">Sign in</Link>
        </Button>
      </div>
    );
  }

  if (token === '' || isLinkUsed) {
    return (
      <div className="space-y-4">
        <Alert role="alert" variant="danger">
          {failure ?? 'This link is not complete. Ask for a new one.'}
        </Alert>
        <Button asChild size="large" className="w-full">
          <Link href="/forgot-password">Get a new link</Link>
        </Button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {failure !== null && (
        <Alert role="alert" variant="danger">
          {failure}
        </Alert>
      )}
      <TextField
        label="New password"
        type="password"
        name="password"
        autoComplete="new-password"
        maxLength={128}
        value={password}
        hint={PASSWORD_HINT}
        error={passwordError}
        onChange={(event) => setPassword(event.target.value)}
      />
      <Button
        type="submit"
        size="large"
        className="w-full"
        aria-disabled={isSending}
      >
        {isSending ? 'Saving…' : 'Save new password'}
      </Button>
    </form>
  );
}
