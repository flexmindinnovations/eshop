'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { getErrorMessage } from '../core/api-client';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { TextField } from '../ui/text-field';
import { register, useAuth } from './auth-session';
import { getReturnPath, withReturnTo } from './return-to';
import {
  focusFirstError,
  getEmailError,
  getNewPasswordError,
  getRequiredError,
  PASSWORD_HINT,
} from './validation';

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
}

export function RegisterForm() {
  const router = useRouter();
  const returnTo = useSearchParams().get('returnTo');
  const auth = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const isSignedIn = auth.status === 'signed-in';
  useEffect(() => {
    if (isSignedIn) {
      router.replace(getReturnPath(returnTo));
    }
  }, [isSignedIn, returnTo, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) {
      return;
    }
    const newErrors: FieldErrors = {
      fullName: getRequiredError(fullName, 'Enter your name'),
      email: getEmailError(email),
      password: getNewPasswordError(password),
    };
    setErrors(newErrors);
    setFailure(null);
    if (Object.values(newErrors).some((error) => error !== undefined)) {
      focusFirstError(event.currentTarget);
      return;
    }

    setIsSending(true);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });
    } catch (error) {
      setFailure(getErrorMessage(error));
      setIsSending(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {failure !== null && (
        <Alert role="alert" variant="danger">
          {failure}
        </Alert>
      )}
      <TextField
        label="Full name"
        name="name"
        autoComplete="name"
        maxLength={200}
        value={fullName}
        error={errors.fullName}
        onChange={(event) => setFullName(event.target.value)}
      />
      <TextField
        label="Email address"
        type="email"
        name="email"
        autoComplete="username"
        value={email}
        error={errors.email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <TextField
        label="Password"
        type="password"
        name="password"
        autoComplete="new-password"
        maxLength={128}
        value={password}
        hint={PASSWORD_HINT}
        error={errors.password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <Button
        type="submit"
        size="large"
        className="w-full"
        aria-disabled={isSending}
      >
        {isSending ? 'Creating your account…' : 'Create account'}
      </Button>
      <p className="text-center text-foreground-muted">
        Have an account?
        <Button asChild variant="link" size="text">
          <Link href={withReturnTo('/sign-in', returnTo)}>Sign in</Link>
        </Button>
      </p>
    </form>
  );
}
