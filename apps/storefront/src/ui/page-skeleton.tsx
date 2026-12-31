'use client';

import { use, type ReactNode } from 'react';
import { getSkeletonDelay } from '../core/skeleton-delay';

/**
 * Put this around the skeleton in a `loading.tsx` or in the `<Suspense>` of a page.
 *
 * After a press on a link the old page stays for a moment. A page that arrives in that time
 * replaces it directly. Without the wait a skeleton would flash by, because React keeps one on
 * the screen for at least 300ms.
 */
export function PageSkeleton({ children }: { children: ReactNode }) {
  const delay = getSkeletonDelay();
  if (delay !== null) {
    // Waiting inside a skeleton makes React keep the old page.
    use(delay);
  }
  return children;
}
