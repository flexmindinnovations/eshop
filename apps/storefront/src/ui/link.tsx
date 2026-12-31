'use client';

import NextLink, { useLinkStatus } from 'next/link';
import type { ComponentProps } from 'react';
import { useReportPending } from '../core/pending-navigation';
import { reportLeavingPage } from '../core/leaving-page';
import { startSkeletonDelay } from '../core/skeleton-delay';

type LinkProps = ComponentProps<typeof NextLink>;
type NavigateHandler = NonNullable<LinkProps['onNavigate']>;

/**
 * Next.js's link, which also shows the progress line when the next page takes a moment, and
 * stops the skeletons of a quick page from flashing by.
 */
export function Link({ children, onNavigate, ...props }: LinkProps) {
  const handleNavigate: NavigateHandler = (event) => {
    startSkeletonDelay();
    reportLeavingPage();
    onNavigate?.(event);
  };

  return (
    <NextLink {...props} onNavigate={handleNavigate}>
      {children}
      <LinkPending />
    </NextLink>
  );
}

/** useLinkStatus only works inside the link. Shows nothing. */
function LinkPending() {
  const { pending } = useLinkStatus();
  useReportPending(pending);
  return null;
}
