import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '../core/cn';

export const buttonVariants = cva(
  'tap-target focus-ring inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg text-center font-semibold whitespace-nowrap transition-colors aria-disabled:cursor-not-allowed [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'bg-primary text-on-primary not-aria-disabled:hover:bg-primary-hover aria-disabled:bg-surface-sunken aria-disabled:text-foreground-muted',
        accent:
          'bg-accent text-on-accent not-aria-disabled:hover:bg-accent-hover aria-disabled:bg-surface-sunken aria-disabled:text-foreground-muted',
        outline:
          'border border-border-strong bg-surface-raised text-foreground not-aria-disabled:hover:bg-surface-sunken aria-disabled:opacity-40',
        ghost:
          'text-foreground not-aria-disabled:hover:bg-surface-sunken aria-disabled:opacity-40',
        link: 'text-link underline-offset-4 hover:underline',
        /** For bold gradients, in both themes. */
        onMesh: 'bg-white text-brand-900 hover:bg-brand-100',
      },
      size: {
        default: 'px-5',
        large: 'min-h-12 px-7 text-lg',
        icon: 'size-11 p-0',
        text: 'px-2',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
);

interface ButtonProps
  extends ComponentProps<'button'>,
    VariantProps<typeof buttonVariants> {
  /** Puts the look on the child instead, for example on a link. */
  asChild?: boolean;
}

/**
 * Use aria-disabled instead of disabled for a button that can turn off while it has
 * focus. A disabled button drops keyboard focus.
 */
export function Button({
  className,
  variant,
  size,
  asChild = false,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) {
    return <Slot.Root className={classes} {...props} />;
  }
  return <button type={type} className={classes} {...props} />;
}
