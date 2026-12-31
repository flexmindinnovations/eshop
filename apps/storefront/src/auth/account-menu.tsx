'use client';

import { ChevronDown, Heart, LogOut, Package, UserRound } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { toast } from 'sonner';
import type { AccountUser } from '@eshop/shared-types';
import { getErrorMessage } from '../core/api-client';
import { useBrowserStore } from '../core/browser-store';
import { Button } from '../ui/button';
import { Link } from '../ui/link';
import { AccountLink } from './account-link';
import { hasSignedInStore, signOut, useAuth } from './auth-session';

const itemClass =
  'flex min-h-control cursor-pointer items-center gap-3 rounded-xl px-3 outline-none select-none data-[highlighted]:bg-primary-subtle data-[highlighted]:text-on-primary-subtle';

/** "Sign in" for guests, and the shopper's name with a menu once they are signed in. */
export function AccountMenu() {
  const hasSignedIn = useBrowserStore(hasSignedInStore);
  const auth = useAuth();

  if (auth.status === 'signed-in') {
    return <SignedInMenu user={auth.user} />;
  }
  // The name is still loading, or it could not be loaded. The account page explains the latter.
  return (
    <Button asChild variant="ghost" className="px-3">
      <AccountLink>
        <UserRound aria-hidden="true" className="size-5" />
        <span className="sr-only md:not-sr-only">
          {hasSignedIn ? 'Account' : 'Sign in'}
        </span>
      </AccountLink>
    </Button>
  );
}

function SignedInMenu({ user }: { user: AccountUser }) {
  async function handleSignOut() {
    try {
      await signOut();
    } catch (error) {
      toast(getErrorMessage(error));
    }
  }

  return (
    // Not modal, so that opening it does not restyle and lock the whole page.
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button variant="ghost" className="group px-3">
          <UserRound aria-hidden="true" className="size-5" />
          <span className="sr-only">Account of </span>
          <span className="sr-only md:not-sr-only md:max-w-24 md:truncate lg:max-w-44">
            {user.full_name}
          </span>
          <ChevronDown
            aria-hidden="true"
            className="hidden size-4 transition-transform group-data-[state=open]:rotate-180 md:block"
          />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="popover-motion z-50 w-64 rounded-2xl border border-border bg-surface-raised p-2 text-foreground shadow-xl"
        >
          <DropdownMenu.Label className="px-3 py-2">
            <span className="block truncate font-medium">{user.full_name}</span>
            <span className="block truncate text-sm text-foreground-muted">
              {user.email}
            </span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item asChild>
            <Link href="/account" className={itemClass}>
              <Package aria-hidden="true" className="size-4" />
              Your orders and details
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild>
            <Link href="/wishlist" className={itemClass}>
              <Heart aria-hidden="true" className="size-4" />
              Your wishlist
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item className={itemClass} onSelect={handleSignOut}>
            <LogOut aria-hidden="true" className="size-4" />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
