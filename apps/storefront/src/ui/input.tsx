import type { ComponentProps } from 'react';
import { cn } from '../core/cn';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'h-11 w-full min-w-0 rounded-lg border border-border-strong bg-surface-raised px-3 text-foreground transition-colors placeholder:text-foreground-muted aria-invalid:border-danger',
        className,
      )}
      {...props}
    />
  );
}
