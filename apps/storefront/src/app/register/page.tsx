import type { Metadata } from 'next';
import { AuthPage } from '../../auth/auth-page';
import { RegisterForm } from '../../auth/register-form';

export const metadata: Metadata = { title: 'Create your account' };

export default function RegisterPage() {
  return (
    <AuthPage
      title="Create your account"
      intro="It takes a minute. Next time, just sign in."
    >
      <RegisterForm />
    </AuthPage>
  );
}
