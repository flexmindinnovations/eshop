import type { ComponentProps } from 'react';
import { cn } from '../core/cn';

/** A quiet grey panel. Most blocks need only space around them, so use it sparingly. */
export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('rounded-xl bg-surface-sunken p-4 sm:p-5', className)}
      {...props}
    />
  );
}
