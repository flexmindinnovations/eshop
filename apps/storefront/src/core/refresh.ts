'use client';

import { useSyncExternalStore } from 'react';

let refreshCount = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Asks everything the browser loaded by itself, such as cart prices, to load again. */
export function refreshBrowserData() {
  refreshCount += 1;
  for (const listener of listeners) {
    listener();
  }
}

/** Goes up with each refresh. Put it in the dependencies of an effect that loads data. */
export function useRefreshCount(): number {
  return useSyncExternalStore(
    subscribe,
    () => refreshCount,
    () => 0,
  );
}
