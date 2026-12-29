'use client';

import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { iconButton } from './button-styles';

interface SlideOverProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  side: 'left' | 'right';
  children: ReactNode;
  /** Stays visible below the scrolling content. */
  footer?: ReactNode;
  /** Lets the content move focus back to the title, for example after removing a row. */
  titleRef?: RefObject<HTMLHeadingElement | null>;
}

/**
 * A panel that slides in from the side of the screen.
 *
 * It is a native modal <dialog>, so the browser keeps focus inside, makes the page
 * behind it inert, closes it on Escape and returns focus to the button that opened it.
 *
 * The panel is solid, not glass: the browser would have to blur the page behind a moving
 * glass panel again for every frame, which makes the slide stutter.
 */
export function SlideOver({
  isOpen,
  onClose,
  title,
  side,
  children,
  footer,
  titleRef,
}: SlideOverProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const ownTitleRef = useRef<HTMLHeadingElement>(null);
  const headingRef = titleRef ?? ownTitleRef;
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (dialogRef.current?.open === false) {
      dialogRef.current.showModal();
    }
    // Start at the title, so a screen reader reads what opened.
    // preventScroll, because the panel is still off screen. Scrolling to the title would
    // make the panel jump into place instead of sliding in.
    headingRef.current?.focus({ preventScroll: true });
  }, [isOpen, headingRef]);

  // Closing waits for the slide-out animation. The dialog has to stay open until then.
  function handleExitComplete() {
    dialogRef.current?.close();
  }

  const offscreen = side === 'right' ? '100%' : '-100%';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-clip bg-transparent p-0 backdrop:bg-transparent"
      onCancel={(event) => {
        // Escape was pressed. Animate out instead of vanishing.
        event.preventDefault();
        onClose();
      }}
      // The browser can also close the dialog by itself. Keep the state in step.
      onClose={onClose}
    >
      <AnimatePresence onExitComplete={handleExitComplete}>
        {isOpen && (
          <motion.div
            key="backdrop"
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
        )}
        {isOpen && (
          <motion.div
            key="panel"
            className={`absolute inset-y-0 flex w-full max-w-md flex-col bg-surface-raised text-foreground shadow-2xl ${
              side === 'right'
                ? 'right-0 sm:rounded-l-3xl'
                : 'left-0 sm:rounded-r-3xl'
            }`}
            initial={{ x: offscreen }}
            animate={{ x: 0 }}
            exit={{ x: offscreen }}
            transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
          >
            <div className="flex items-center justify-between gap-4 px-5 pt-4 pb-3">
              <h2
                id={titleId}
                ref={headingRef}
                tabIndex={-1}
                className="text-xl focus-visible:shadow-none focus-visible:outline-none"
              >
                {title}
              </h2>
              <button type="button" className={iconButton} onClick={onClose}>
                <X aria-hidden="true" className="size-5" />
                <span className="sr-only">Close {title.toLowerCase()}</span>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-5">
              {children}
            </div>
            {footer !== undefined && (
              <div className="border-t border-border px-5 py-4">{footer}</div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </dialog>
  );
}
