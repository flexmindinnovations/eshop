'use client';

import { useRef, type RefObject } from 'react';

/**
 * Focus handling for dialogs and drawers that are opened by state, not by a Radix
 * trigger. It starts at the title and later returns to whatever had focus before.
 */
export function useDialogFocus(titleRef: RefObject<HTMLElement | null>) {
  const openerRef = useRef<HTMLElement | null>(null);

  return {
    onOpenAutoFocus(event: Event) {
      event.preventDefault();
      openerRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      // preventScroll, because a drawer is still off screen here. Scrolling to it
      // would make it jump into place instead of sliding in.
      titleRef.current?.focus({ preventScroll: true });
    },
    onCloseAutoFocus(event: Event) {
      event.preventDefault();
      openerRef.current?.focus({ preventScroll: true });
    },
  };
}
