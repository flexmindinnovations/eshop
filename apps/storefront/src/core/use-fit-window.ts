'use client';

import { useLayoutEffect, type RefObject } from 'react';

const GAP_BELOW = 16;
// In a very low window a short list that scrolls is still easier to use than none.
const MIN_HEIGHT = 160;

/** The room between the top of an element and the bottom of the window. */
export function getAvailableHeight(top: number, windowHeight: number): number {
  return Math.max(MIN_HEIGHT, Math.floor(windowHeight - top - GAP_BELOW));
}

/**
 * Keeps a sticky element that scrolls by itself inside the window. Before the page has scrolled
 * it starts lower, below the title, so it has less room than later. CSS cannot tell the two apart.
 */
export function useFitWindow(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) {
      return;
    }

    function fit(target: HTMLElement) {
      const stickyTop = parseFloat(getComputedStyle(target).top) || 0;
      // At the end of the page the element moves up with it, and needs no more height.
      const top = Math.max(stickyTop, target.getBoundingClientRect().top);
      const height = `${getAvailableHeight(top, window.innerHeight)}px`;
      if (target.style.maxHeight !== height) {
        target.style.maxHeight = height;
      }
    }

    const handleChange = () => fit(element);
    handleChange();
    window.addEventListener('scroll', handleChange, { passive: true });
    window.addEventListener('resize', handleChange);
    // The title above can get longer or shorter with another category.
    const observer = new ResizeObserver(handleChange);
    observer.observe(document.body);
    return () => {
      window.removeEventListener('scroll', handleChange);
      window.removeEventListener('resize', handleChange);
      observer.disconnect();
    };
  }, [ref]);
}
