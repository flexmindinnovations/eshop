'use client';

import { useEffect, useSyncExternalStore } from 'react';

let pendingCount = 0;
const listeners = new Set<() => void>();

function changeCount(change: number) {
  pendingCount += change;
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Shows the progress line at the top of the page while `isPending` is true. */
export function useReportPending(isPending: boolean) {
  useEffect(() => {
    if (!isPending) {
      return;
    }
    changeCount(1);
    return () => changeCount(-1);
  }, [isPending]);
}

/** True while a page or its new contents are on their way. */
export function useIsNavigating(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => pendingCount > 0,
    () => false,
  );
}
