'use client';

import type { ComponentProps } from 'react';
import { useBrowserStore } from '../core/browser-store';
import { Link } from '../ui/link';
import { hasSignedInStore } from './auth-session';

/** Goes to the account, or straight to the sign-in page for guests. */
export function AccountLink(props: Omit<ComponentProps<typeof Link>, 'href'>) {
  const hasSignedIn = useBrowserStore(hasSignedInStore);
  return <Link {...props} href={hasSignedIn ? '/account' : '/sign-in'} />;
}
