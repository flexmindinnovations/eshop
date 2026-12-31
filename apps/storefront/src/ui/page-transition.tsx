import type { ReactNode } from 'react';

/**
 * Fades a page in. Put it around the contents of every page. The animation is in app/global.css.
 * Only opacity changes, so it stays smooth while the page is still busy.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
