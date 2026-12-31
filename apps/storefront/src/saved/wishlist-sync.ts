'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import type { Wishlist, WishlistMergeRequest } from '@eshop/shared-types';
import {
  hasSignedInStore,
  sendAsCustomer,
  useAuth,
} from '../auth/auth-session';
import { getErrorMessage } from '../core/api-client';
import { createBrowserStore } from '../core/browser-store';
import { useRefreshCount } from '../core/refresh';
import { toggleWishlist, wishlistStore } from './saved-products';

/**
 * Keeps the browser's wishlist the same as the one in the account.
 *
 * Hearts change at once and the API follows. Requests run one after the other, so that a quick
 * second tap cannot overtake the first.
 */

/** The id of the account that the browser's list belongs to. Empty for a guest's own list. */
export const wishlistOwnerStore = createBrowserStore(
  'eshop.wishlist-owner.v1',
  '',
  (saved) => (typeof saved === 'string' ? saved : ''),
);

let lastRequest: Promise<void> = Promise.resolve();
let waitingChanges = 0;

function runInOrder(task: () => Promise<void>): Promise<void> {
  lastRequest = lastRequest.then(task);
  return lastRequest;
}

function acceptAnswer(wishlist: Wishlist) {
  // While newer taps wait for their turn, this answer does not include them yet.
  if (waitingChanges === 0) {
    wishlistStore.set(wishlist.slugs);
  }
}

/** Saves or removes the product. Returns true when it is saved afterwards. */
export function changeWishlist(slug: string): boolean {
  const isSaved = toggleWishlist(slug);
  if (hasSignedInStore.get()) {
    waitingChanges += 1;
    void runInOrder(() => sendChange(slug, isSaved));
  }
  return isSaved;
}

async function sendChange(slug: string, isSaved: boolean): Promise<void> {
  try {
    const wishlist = await sendAsCustomer<Wishlist>(
      isSaved ? 'PUT' : 'DELETE',
      `/account/wishlist/${slug}`,
    );
    waitingChanges -= 1;
    acceptAnswer(wishlist);
  } catch (error) {
    waitingChanges -= 1;
    // Put the heart back, unless a later tap already did.
    if (wishlistStore.get().includes(slug) === isSaved) {
      toggleWishlist(slug);
    }
    toast('Your wishlist was not changed', {
      description: getErrorMessage(error),
    });
  }
}

/** Loads the account's list. The first time, a guest's list is added to it. */
export function syncWishlist(userId: string): Promise<void> {
  return runInOrder(async () => {
    try {
      if (wishlistOwnerStore.get() === '') {
        const body: WishlistMergeRequest = { slugs: wishlistStore.get() };
        const merged = await sendAsCustomer<Wishlist>(
          'POST',
          '/account/wishlist/merge',
          body,
        );
        wishlistOwnerStore.set(userId);
        acceptAnswer(merged);
        return;
      }
      const wishlist = await sendAsCustomer<Wishlist>(
        'GET',
        '/account/wishlist',
      );
      wishlistOwnerStore.set(userId);
      acceptAnswer(wishlist);
    } catch (error) {
      // The browser's copy still works. The next page load tries again.
      console.error('Could not load the wishlist', error);
    }
  });
}

/** After signing out, the next person at this computer must not see the list. */
export function clearAccountWishlist() {
  if (wishlistOwnerStore.get() !== '') {
    wishlistOwnerStore.set('');
    wishlistStore.set([]);
  }
}

/** Belongs once in the layout. Shows nothing. */
export function WishlistSync() {
  const auth = useAuth();
  const refreshCount = useRefreshCount();
  const userId = auth.status === 'signed-in' ? auth.user.id : null;
  const isGuest = auth.status === 'guest';

  useEffect(() => {
    if (userId !== null) {
      void syncWishlist(userId);
    } else if (isGuest) {
      clearAccountWishlist();
    }
  }, [userId, isGuest, refreshCount]);

  return null;
}
