'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

// Always shown this close to the top of the page.
const TOP_AREA_PX = 100;
// Small movements, such as a resting finger, do not count as scrolling.
const MIN_MOVEMENT_PX = 8;

/**
 * The second row of the header. It leaves when the shopper scrolls down and comes back when
 * they scroll up. This only sets data-state: header.tsx moves the header, using transform and
 * opacity, so the page below keeps its place. Without children the row takes no space.
 */
export function DepartmentRow({ children }: { children: ReactNode }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;

    function handleScroll() {
      const y = window.scrollY;
      if (y <= TOP_AREA_PX) {
        lastY = y;
        setIsHidden(false);
        return;
      }
      if (Math.abs(y - lastY) < MIN_MOVEMENT_PX) {
        return;
      }
      const isScrollingDown = y > lastY;
      lastY = y;
      // Someone who moves through the links with the keyboard must see where they are.
      const hasKeyboardFocus =
        rowRef.current?.querySelector(':focus-visible') != null;
      setIsHidden(isScrollingDown && !hasKeyboardFocus);
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div
      ref={rowRef}
      data-department-row={isHidden ? 'hidden' : 'shown'}
      onFocus={() => setIsHidden(false)}
      className="hidden h-(--department-row) border-t border-foreground/20 transition-opacity duration-250 ease-out data-[department-row=hidden]:pointer-events-none data-[department-row=hidden]:opacity-0 data-[department-row=hidden]:duration-150 lg:not-empty:block"
    >
      {children}
    </div>
  );
}
