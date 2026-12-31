'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { ChangePasswordRequest } from '@eshop/shared-types';
import { sendAsCustomer } from '../auth/auth-session';
import {
  focusFirstError,
  getNewPasswordError,
  getRequiredError,
  PASSWORD_HINT,
} from '../auth/validation';
import { getErrorMessage } from '../core/api-client';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { TextField } from '../ui/text-field';

export function PasswordForm({ email }: { email: string }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errors, setErrors] = useState<{ current?: string; new?: string }>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) {
      return;
    }
    const newErrors = {
      current: getRequiredError(currentPassword, 'Enter your current password'),
      new: getNewPasswordError(newPassword),
    };
    setErrors(newErrors);
    setFailure(null);
    if (newErrors.current !== undefined || newErrors.new !== undefined) {
      focusFirstError(event.currentTarget);
      return;
    }

    setIsSending(true);
    try {
      const body: ChangePasswordRequest = {
        current_password: currentPassword,
        new_password: newPassword,
      };
      await sendAsCustomer<void>('POST', '/account/password', body);
      setCurrentPassword('');
      setNewPassword('');
      toast('Your password is changed', {
        description: 'Your other devices are signed out.',
      });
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
      {/* Tells password managers which account the new password belongs to. */}
      <input
        type="text"
        name="username"
        autoComplete="username"
        value={email}
        readOnly
        hidden
      />
      <TextField
        label="Current password"
        type="password"
        autoComplete="current-password"
        maxLength={128}
        value={currentPassword}
        error={errors.current}
        onChange={(event) => setCurrentPassword(event.target.value)}
      />
      <TextField
        label="New password"
        type="password"
        autoComplete="new-password"
        maxLength={128}
        value={newPassword}
        hint={PASSWORD_HINT}
        error={errors.new}
        onChange={(event) => setNewPassword(event.target.value)}
      />
      <Button type="submit" variant="outline" aria-disabled={isSending}>
        {isSending ? 'Saving…' : 'Change password'}
      </Button>
    </form>
  );
}
