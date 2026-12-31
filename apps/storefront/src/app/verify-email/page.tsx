import type { Metadata } from 'next';
import { AuthPage } from '../../auth/auth-page';
import { VerifyEmail } from '../../auth/verify-email';

export const metadata: Metadata = { title: 'Confirm your email address' };

export default function VerifyEmailPage() {
  return (
    <AuthPage
      title="Confirm your email address"
      intro="So that order updates reach you."
    >
      <VerifyEmail />
    </AuthPage>
  );
}
