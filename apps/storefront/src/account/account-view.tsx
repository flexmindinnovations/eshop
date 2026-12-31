'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { AccountUser } from '@eshop/shared-types';
import {
  loadSignIn,
  sendAsCustomer,
  signOut,
  useAuth,
} from '../auth/auth-session';
import { getErrorMessage } from '../core/api-client';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { OrderHistory } from './order-history';
import { PasswordForm } from './password-form';
import { ProfileForm } from './profile-form';

export function AccountView() {
  const router = useRouter();
  const auth = useAuth();

  const isGuest = auth.status === 'guest';
  useEffect(() => {
    // Also after signing out here or in another tab.
    if (isGuest) {
      router.replace('/sign-in');
    }
  }, [isGuest, router]);

  async function handleSignOut() {
    try {
      await signOut();
    } catch (error) {
      toast(getErrorMessage(error));
    }
  }

  return (
    <>
      <div className="mt-1 mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">Your account</h1>
        {auth.status === 'signed-in' && (
          <Button variant="outline" onClick={handleSignOut}>
            Sign out
          </Button>
        )}
      </div>

      {(auth.status === 'loading' || isGuest) && (
        <p className="py-12 text-center">Loading your account…</p>
      )}
      {auth.status === 'failed' && (
        <Alert
          role="alert"
          variant="danger"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          We could not load your account.
          <Button variant="outline" onClick={() => void loadSignIn()}>
            Try again
          </Button>
        </Alert>
      )}
      {auth.status === 'signed-in' && <AccountDetails user={auth.user} />}
    </>
  );
}

function AccountDetails({ user }: { user: AccountUser }) {
  return (
    <>
      {!user.is_email_verified && <ConfirmEmailNotice email={user.email} />}
      <div className="grid grid-cols-1 items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="orders-heading">
          <h2 id="orders-heading" className="mb-2 text-xl">
            Your orders
          </h2>
          <OrderHistory />
        </section>
        <div className="space-y-3">
          <Card>
            <h2 className="mb-3 text-xl">Your details</h2>
            <ProfileForm user={user} />
          </Card>
          <Card>
            <h2 className="mb-3 text-xl">Password</h2>
            <PasswordForm email={user.email} />
          </Card>
        </div>
      </div>
    </>
  );
}

function ConfirmEmailNotice({ email }: { email: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function handleResend() {
    if (isSending) {
      return;
    }
    setIsSending(true);
    try {
      await sendAsCustomer<null>('POST', '/account/email/verification');
      setMessage(`We sent a new link to ${email}.`);
    } catch (error) {
      setMessage(getErrorMessage(error));
    }
    setIsSending(false);
  }

  return (
    <Alert className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <p role="status">
        {message ??
          `Please confirm ${email} with the link that we emailed you.`}
      </p>
      <Button
        variant="outline"
        aria-disabled={isSending}
        onClick={handleResend}
      >
        Send a new link
      </Button>
    </Alert>
  );
}
