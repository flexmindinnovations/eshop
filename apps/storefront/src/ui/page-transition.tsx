import { ViewTransition, type ReactNode } from 'react';

/**
 * Fades one page out and the next one in. Put it around the contents of every page.
 * New filters on the same page do not play it, and neither does the Back button.
 * The animations are in app/global.css.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}

/** The name that ties a product's picture in a list to the one on its page. */
export function getPictureTransitionName(productSlug: string): string {
  return `product-${productSlug}`;
}
