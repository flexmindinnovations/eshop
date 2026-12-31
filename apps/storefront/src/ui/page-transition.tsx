import { ViewTransition, type ReactNode } from 'react';

/** Marks a change that the shopper asked for, unlike data that arrives by itself. */
export const NAVIGATION_TYPE = 'navigation';

// Without the type nothing moves. A skeleton gives way to its page at once, and a first load
// must not animate: React would hold the page back until its fonts have loaded.
const PAGE_ANIMATIONS = { [NAVIGATION_TYPE]: 'page', default: 'none' };
const SKELETON_ANIMATIONS = { [NAVIGATION_TYPE]: 'skeleton', default: 'none' };

/**
 * Fades one page out and the next one in. Put it around the contents of every page. New filters on the same page do not play it, and neither does the Back button.
 * The animations are in app/global.css.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      enter={PAGE_ANIMATIONS}
      exit={PAGE_ANIMATIONS}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}

/**
 * The same for a loading.tsx, but quicker: React cannot show the real page until this
 * animation has ended.
 */
export function SkeletonTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      enter={SKELETON_ANIMATIONS}
      exit={PAGE_ANIMATIONS}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}

/** The name that ties a product's picture in a list to the one on its page. */
export function getPictureTransitionName(productSlug: string): string {
  return `product-${productSlug}`;
}
