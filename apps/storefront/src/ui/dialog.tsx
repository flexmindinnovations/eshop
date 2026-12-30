'use client';

import { X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useRef, type ReactNode } from 'react';
import { Button } from './button';
import { useDialogFocus } from './dialog-focus';

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
  children: ReactNode;
}

/** A small window in the middle of the screen. */
export function Dialog({
  isOpen,
  onClose,
  title,
  description,
  children,
}: DialogProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const focusHandlers = useDialogFocus(titleRef);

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
        {/* This layer does the centring, so the panel's transform is free to animate. */}
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
          <DialogPrimitive.Content
            {...focusHandlers}
            className="popover-motion pointer-events-auto relative max-h-full w-full max-w-md overflow-y-auto rounded-3xl bg-surface-raised p-6 sm:p-8 text-foreground shadow-2xl"
          >
            <DialogPrimitive.Title
              ref={titleRef}
              tabIndex={-1}
              className="pr-10 text-2xl focus-visible:shadow-none focus-visible:outline-none"
            >
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="mt-1 mb-5 text-sm text-foreground-muted">
              {description}
            </DialogPrimitive.Description>
            {children}
            <DialogPrimitive.Close asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close"
                className="absolute top-3 right-3"
              >
                <X aria-hidden="true" className="size-5" />
              </Button>
            </DialogPrimitive.Close>
          </DialogPrimitive.Content>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
