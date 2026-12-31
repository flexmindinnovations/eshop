'use client';

import { X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useRef, type ReactNode, type RefObject } from 'react';
import { cn } from '../core/cn';
import { Button } from './button';
import { useDialogFocus } from './dialog-focus';

interface SheetProps {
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
 * A drawer that slides in from the side. Radix keeps focus inside, hides the page
 * behind it from screen readers and closes it on Escape.
 *
 * The panel is solid, not glass: a moving blur has to be drawn again for every frame,
 * which makes the slide stutter.
 */
export function Sheet({
  isOpen,
  onClose,
  title,
  side,
  children,
  footer,
  titleRef,
}: SheetProps) {
  const ownTitleRef = useRef<HTMLHeadingElement>(null);
  const headingRef = titleRef ?? ownTitleRef;
  const focusHandlers = useDialogFocus(headingRef);

  return (
    <DialogPrimitive.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <DialogPrimitive.Content
          {...focusHandlers}
          aria-describedby={undefined}
          className={cn(
            'fixed inset-y-2 z-50 flex w-[calc(100%-1rem)] max-w-md flex-col overflow-hidden rounded-2xl bg-surface-raised text-foreground shadow-2xl',
            side === 'right' &&
              'right-2 data-[state=closed]:animate-slide-out-right data-[state=open]:animate-slide-in-right',
            side === 'left' &&
              'left-2 data-[state=closed]:animate-slide-out-left data-[state=open]:animate-slide-in-left',
          )}
        >
          <div className="flex items-center justify-between gap-4 py-2 pr-2 pl-5">
            <DialogPrimitive.Title
              ref={headingRef}
              tabIndex={-1}
              className="text-2xl focus-visible:shadow-none focus-visible:outline-none"
            >
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Close ${title.toLowerCase()}`}
              >
                <X aria-hidden="true" className="size-5" />
              </Button>
            </DialogPrimitive.Close>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-1">
            {children}
          </div>
          {footer !== undefined && (
            <div className="border-t border-border px-5 py-4">{footer}</div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
