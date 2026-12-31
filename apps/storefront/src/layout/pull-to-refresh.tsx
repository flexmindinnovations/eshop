'use client';

import { RotateCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import { useReportPending } from '../core/pending-navigation';
import { refreshBrowserData } from '../core/refresh';

// How far the indicator has to come down before letting go refreshes the page.
const TRIGGER_PX = 72;
const MAX_PULL_PX = 104;
// The indicator follows at half the speed of the finger, which feels like a spring.
const RESISTANCE = 0.5;
// Decides between a pull down and a sideways swipe on a carousel.
const DIRECTION_PX = 8;
// Without this a quick answer makes the spinner blink.
const MIN_SPIN_MS = 500;

/**
 * Pulling the page down from the very top loads fresh prices and stock, without
 * reloading the whole page. For touch only: everyone else has the browser's button.
 */
export function PullToRefresh({ children }: { children: ReactNode }) {
  const router = useRouter();
  const areaRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLDivElement>(null);
  const isBusyRef = useRef(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isRefreshing, startTransition] = useTransition();
  useReportPending(isRefreshing);

  const isBusy = isRefreshing || isSpinning;

  useEffect(() => {
    isBusyRef.current = isBusy;
    if (!isBusy) {
      moveIndicator(indicatorRef.current, 0, true);
    }
  }, [isBusy]);

  useEffect(() => {
    const area = areaRef.current;
    if (area === null) {
      return;
    }
    const touchArea = area;
    let startX = 0;
    let startY = 0;
    let state: 'idle' | 'undecided' | 'pulling' = 'idle';
    let pullPx = 0;
    let isListeningToMoves = false;
    let spinTimer: ReturnType<typeof setTimeout> | undefined;

    function handleStart(event: TouchEvent) {
      const isInForm =
        event.target instanceof Element &&
        event.target.closest('form') !== null;
      const canPull =
        event.touches.length === 1 &&
        window.scrollY <= 0 &&
        !isBusyRef.current &&
        !isInForm;
      state = canPull ? 'undecided' : 'idle';
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
      pullPx = 0;
    }

    function handleMove(event: TouchEvent) {
      if (state === 'idle') {
        return;
      }
      const movedX = event.touches[0].clientX - startX;
      const movedY = event.touches[0].clientY - startY;

      if (state === 'undecided') {
        if (movedY < 0 || Math.abs(movedX) > Math.max(movedY, DIRECTION_PX)) {
          state = 'idle';
          return;
        }
        if (movedY < DIRECTION_PX) {
          return;
        }
        state = 'pulling';
      }

      // Keeps the browser from starting its own scroll or refresh.
      if (event.cancelable) {
        event.preventDefault();
      }
      pullPx = Math.min(Math.max(movedY * RESISTANCE, 0), MAX_PULL_PX);
      moveIndicator(indicatorRef.current, pullPx, false);
    }

    function handleEnd() {
      if (state !== 'pulling') {
        return;
      }
      state = 'idle';
      if (pullPx < TRIGGER_PX) {
        moveIndicator(indicatorRef.current, 0, true);
        return;
      }
      moveIndicator(indicatorRef.current, TRIGGER_PX, true);
      setIsSpinning(true);
      spinTimer = setTimeout(() => setIsSpinning(false), MIN_SPIN_MS);
      refreshBrowserData();
      startTransition(() => router.refresh());
    }

    function handleCancel() {
      if (state === 'pulling') {
        moveIndicator(indicatorRef.current, 0, true);
      }
      state = 'idle';
    }

    // A listener that can stop scrolling makes the browser wait for it before each scroll.
    // So it is only there while the page is at the very top.
    function handleScroll() {
      const isAtTop = window.scrollY <= 0;
      if (isAtTop === isListeningToMoves) {
        return;
      }
      isListeningToMoves = isAtTop;
      if (isAtTop) {
        touchArea.addEventListener('touchmove', handleMove, { passive: false });
      } else {
        touchArea.removeEventListener('touchmove', handleMove);
      }
    }

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    touchArea.addEventListener('touchstart', handleStart, { passive: true });
    touchArea.addEventListener('touchend', handleEnd);
    touchArea.addEventListener('touchcancel', handleCancel);
    return () => {
      clearTimeout(spinTimer);
      window.removeEventListener('scroll', handleScroll);
      touchArea.removeEventListener('touchmove', handleMove);
      touchArea.removeEventListener('touchstart', handleStart);
      touchArea.removeEventListener('touchend', handleEnd);
      touchArea.removeEventListener('touchcancel', handleCancel);
    };
  }, [router]);

  return (
    <div ref={areaRef} className="relative">
      <p role="status" className="sr-only">
        {isBusy ? 'Refreshing' : ''}
      </p>
      {/* It waits above the top edge, behind the header. */}
      <div
        ref={indicatorRef}
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 left-1/2 z-30 -ml-5.5 flex size-11 items-center justify-center rounded-full bg-primary text-on-primary opacity-0 shadow-lg"
      >
        <RotateCw className={isBusy ? 'size-5 animate-spin' : 'size-5'} />
      </div>
      {children}
    </div>
  );
}

/** Set directly, not through React state, so it keeps up with the finger. */
function moveIndicator(
  indicator: HTMLDivElement | null,
  pullPx: number,
  isAnimated: boolean,
) {
  if (indicator === null) {
    return;
  }
  indicator.style.transition = isAnimated
    ? 'transform 250ms var(--es-ease-standard), opacity 250ms'
    : 'none';
  indicator.style.transform = `translateY(${pullPx}px) rotate(${pullPx * 3}deg)`;
  indicator.style.opacity = String(Math.min(pullPx / (TRIGGER_PX / 2), 1));
}
