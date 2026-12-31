'use client';

import { UserRound } from 'lucide-react';
import { useBrowserStore } from '../core/browser-store';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { hasSignedInStore } from './auth-session';

export function AccountLink() {
  const hasSignedIn = useBrowserStore(hasSignedInStore);

  return (
    <Button asChild variant="ghost" size="icon">
      <Link
        href={hasSignedIn ? '/account' : '/sign-in'}
        aria-label={hasSignedIn ? 'Your account' : 'Sign in'}
      >
        <UserRound aria-hidden="true" className="size-5" />
      </Link>
    </Button>
  );
}
