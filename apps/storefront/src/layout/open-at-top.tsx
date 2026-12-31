'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { FILTER_CHANGE_EVENT } from '../core/filter-change';

/**
 * Opens every page at the top. Next.js leaves the scroll position alone when the top of the
 * new page is within the window, and does not know that the sticky header covers it. So after
 * a short scroll the title of the next page would sit under the header.
 *
 * The Back button and new filters keep their place. Shows nothing.
 */
export function OpenAtTop() {
  const pathname = usePathname();
  const address = `${pathname}?${useSearchParams().toString()}`;
  const lastAddress = useRef(address);
  const keepsPlace = useRef(false);

  useEffect(() => {
    function keepPlace() {
      keepsPlace.current = true;
    }
    // A click means that the shopper goes somewhere new, whatever happened before it.
    function forget() {
      keepsPlace.current = false;
    }
    window.addEventListener('popstate', keepPlace);
    window.addEventListener(FILTER_CHANGE_EVENT, keepPlace);
    window.addEventListener('click', forget, { capture: true });
    return () => {
      window.removeEventListener('popstate', keepPlace);
      window.removeEventListener(FILTER_CHANGE_EVENT, keepPlace);
      window.removeEventListener('click', forget, { capture: true });
    };
  }, []);

  // Before the browser paints, so the page is never seen in the wrong place.
  useLayoutEffect(() => {
    if (lastAddress.current === address) {
      return;
    }
    lastAddress.current = address;
    if (!keepsPlace.current && window.location.hash === '') {
      window.scrollTo(0, 0);
    }
  }, [address]);

  return null;
}
