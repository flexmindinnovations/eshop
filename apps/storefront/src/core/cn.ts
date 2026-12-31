import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// The spacing names that libs/ui-tokens adds to Tailwind, as in h-control and px-gutter.
const mergeClasses = extendTailwindMerge({
  extend: { theme: { spacing: ['control', 'gutter', 'section'] } },
});

/** Joins class names. When two set the same property, the later one wins. */
export function cn(...classes: ClassValue[]): string {
  return mergeClasses(clsx(classes));
}
