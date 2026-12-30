import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '../core/cn';

const alertVariants = cva('rounded-xl px-4 py-3 text-sm', {
  variants: {
    variant: {
      success: 'bg-success-subtle text-success',
      warning: 'bg-warning-subtle text-warning',
      danger: 'bg-danger-subtle text-danger',
    },
  },
  defaultVariants: { variant: 'warning' },
});

/** A coloured message box. Add role="alert" when it appears after an action failed. */
export function Alert({
  className,
  variant,
  ...props
}: ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  return (
    <div className={cn(alertVariants({ variant }), className)} {...props} />
  );
}
