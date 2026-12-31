'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { keepPlaceFor, takeKeptPlace, toAddress } from '../core/kept-places';

/**
 * Opens every page at the top. Next.js leaves the scroll position alone when the top of the
 * new page is within the window, and does not know that the sticky header covers it. So after
 * a short scroll the title of the next page would sit under the header.
 *
 * The Back button and new filters keep their place. Shows nothing.
 */
export function OpenAtTop() {
  const address = toAddress(usePathname(), useSearchParams().toString());
  const lastAddress = useRef(address);

  useEffect(() => {
    // The Back and Forward buttons. The browser has already changed the address.
    function handlePopState() {
      keepPlaceFor(window.location.href);
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Before the browser paints, so the page is never seen in the wrong place.
  useLayoutEffect(() => {
    if (lastAddress.current === address) {
      return;
    }
    lastAddress.current = address;
    const keepsPlace = takeKeptPlace(address);
    if (!keepsPlace && window.location.hash === '') {
      window.scrollTo(0, 0);
    }
  }, [address]);

  return null;
}
