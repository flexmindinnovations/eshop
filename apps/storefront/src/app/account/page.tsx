import type { Metadata } from 'next';
import { AccountView } from '../../account/account-view';
import { Breadcrumbs } from '../../catalog/breadcrumbs';
import { PageTransition } from '../../ui/page-transition';

export const metadata: Metadata = { title: 'Your account' };

export default function AccountPage() {
  return (
    <PageTransition>
      <div className="page-width pt-2 pb-section">
        <Breadcrumbs
          trail={[
            { label: 'Home', href: '/' },
            { label: 'Your account', href: '/account' },
          ]}
        />
        <AccountView />
      </div>
    </PageTransition>
  );
}
