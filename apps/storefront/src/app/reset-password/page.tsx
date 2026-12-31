import type { Metadata } from 'next';
import { AuthPage } from '../../auth/auth-page';
import { ResetPasswordForm } from '../../auth/reset-password-form';

export const metadata: Metadata = { title: 'Choose a new password' };

export default function ResetPasswordPage() {
  return (
    <AuthPage
      title="Choose a new password"
      intro="This signs you out on all your devices."
    >
      <ResetPasswordForm />
    </AuthPage>
  );
}
