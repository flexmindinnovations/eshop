import type { ComponentProps } from 'react';
import { cn } from '../core/cn';

/** The white panel that every block of a page sits on. */
export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-surface-raised p-4 sm:p-6',
        className,
      )}
      {...props}
    />
  );
}
