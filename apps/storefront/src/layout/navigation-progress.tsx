'use client';

import { useIsNavigating } from '../core/pending-navigation';

/** A thin line at the top of the screen. Quick navigations finish before it appears. */
export function NavigationProgress() {
  if (!useIsNavigating()) {
    return null;
  }
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.75 origin-left animate-progress bg-primary"
    />
  );
}
