import type { ReactNode } from 'react';
import { cn } from '../core/cn';

/** A grey shape in the place of something that is still loading. Give it that thing's size. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('rounded-md bg-surface-sunken', className)} />;
}

/**
 * Holds the grey shapes of one part of the page. Screen readers hear the label instead.
 * The whole group fades in and out together, which is one animation however many shapes it has.
 */
export function LoadingArea({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className={cn('animate-pulse', className)}>
        {children}
      </div>
    </div>
  );
}

/** Stands in for a total, as tall as the text around it. A dash when it could not be loaded. */
export function PriceSkeleton({ hasFailed }: { hasFailed: boolean }) {
  if (hasFailed) {
    return '–';
  }
  return (
    <span
      aria-hidden="true"
      className="inline-block h-[0.8em] w-20 animate-pulse rounded-md bg-border"
    />
  );
}
