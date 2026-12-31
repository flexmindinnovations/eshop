import type { Metadata } from 'next';
import { AuthPage } from '../../auth/auth-page';
import { ForgotPasswordForm } from '../../auth/forgot-password-form';

export const metadata: Metadata = { title: 'Forgot your password?' };

export default function ForgotPasswordPage() {
  return (
    <AuthPage
      title="Forgot your password?"
      intro="We will email you a link to choose a new one."
    >
      <ForgotPasswordForm />
    </AuthPage>
  );
}
