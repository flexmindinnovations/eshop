import type { Metadata } from 'next';
import { AuthPage } from '../../auth/auth-page';
import { SignInForm } from '../../auth/sign-in-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function SignInPage() {
  return (
    <AuthPage
      title="Sign in"
      intro="See your orders and keep your details in one place."
    >
      <SignInForm />
    </AuthPage>
  );
}
