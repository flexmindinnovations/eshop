'use client';

import { useSyncExternalStore } from 'react';

function subscribeToHash(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

function readToken(): string {
  return new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '';
}

/**
 * The token from an emailed link. It comes after a #, so it is never sent to a server with the
 * page's address. Null until the page is interactive, and empty when there is none.
 */
export function useLinkToken(): string | null {
  return useSyncExternalStore(subscribeToHash, readToken, () => null);
}
