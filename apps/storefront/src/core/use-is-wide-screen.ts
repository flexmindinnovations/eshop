'use client';

import { useSyncExternalStore } from 'react';

// Tailwind's lg breakpoint.
const WIDE_SCREEN = '(min-width: 64rem)';

function subscribe(listener: () => void) {
  const query = window.matchMedia(WIDE_SCREEN);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

/** True on large screens, and in the server's HTML, which has to suit every screen. */
export function useIsWideScreen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE_SCREEN).matches,
    () => true,
  );
}
