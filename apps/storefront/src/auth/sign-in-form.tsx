'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { getErrorMessage } from '../core/api-client';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { TextField } from '../ui/text-field';
import { signIn, useAuth } from './auth-session';
import { getReturnPath, withReturnTo } from './return-to';
import { focusFirstError, getEmailError, getRequiredError } from './validation';

export function SignInForm() {
  const router = useRouter();
  const returnTo = useSearchParams().get('returnTo');
  const auth = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );
  const [failure, setFailure] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const isSignedIn = auth.status === 'signed-in';
  useEffect(() => {
    // Runs after signing in here, and for people who were signed in already.
    if (isSignedIn) {
      router.replace(getReturnPath(returnTo));
    }
  }, [isSignedIn, returnTo, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) {
      return;
    }
    const newErrors = {
      email: getEmailError(email),
      password: getRequiredError(password, 'Enter your password'),
    };
    setErrors(newErrors);
    setFailure(null);
    if (newErrors.email !== undefined || newErrors.password !== undefined) {
      focusFirstError(event.currentTarget);
      return;
    }

    setIsSending(true);
    try {
      await signIn({ email: email.trim(), password });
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
        label="Email address"
        type="email"
        name="email"
        autoComplete="username"
        value={email}
        error={errors.email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <div>
        <TextField
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          error={errors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button asChild variant="link" size="text" className="mt-1 -ml-2">
          <Link href="/forgot-password">Forgot your password?</Link>
        </Button>
      </div>
      <Button
        type="submit"
        size="large"
        className="w-full"
        aria-disabled={isSending}
      >
        {isSending ? 'Signing in…' : 'Sign in'}
      </Button>
      <p className="text-center text-foreground-muted">
        New to eShop?
        <Button asChild variant="link" size="text">
          <Link href={withReturnTo('/register', returnTo)}>
            Create an account
          </Link>
        </Button>
      </p>
    </form>
  );
}
