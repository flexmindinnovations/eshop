'use client';

import { useSyncExternalStore } from 'react';

function subscribeToNothing() {
  return () => undefined;
}

/**
 * False in the server's HTML and true once the page is interactive. Use it where
 * "empty" and "not read from the browser yet" must look different.
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}
