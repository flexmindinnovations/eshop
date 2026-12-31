import type { ComponentProps } from 'react';
import { cn } from '../core/cn';

/** 16px text on touch screens, because iPhones zoom in on smaller inputs. */
export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'h-control w-full min-w-0 rounded-full border border-border-strong bg-surface-raised px-4 text-foreground pointer-coarse:text-lg transition-colors placeholder:text-foreground-muted aria-invalid:border-danger',
        className,
      )}
      {...props}
    />
  );
}
