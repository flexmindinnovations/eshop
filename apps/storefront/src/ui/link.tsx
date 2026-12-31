'use client';

import NextLink, { useLinkStatus } from 'next/link';
import type { ComponentProps } from 'react';
import { useReportPending } from '../core/pending-navigation';
import { NAVIGATION_TYPE } from './page-transition';

const NAVIGATION_TYPES = [NAVIGATION_TYPE];

/** Next.js's link, which also shows the progress line when the next page takes a moment. */
export function Link({ children, ...props }: ComponentProps<typeof NextLink>) {
  return (
    <NextLink transitionTypes={NAVIGATION_TYPES} {...props}>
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
