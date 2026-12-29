// Shared looks for buttons and for links that look like buttons.

const base =
  'tap-target focus-ring inline-flex items-center justify-center gap-2 rounded-xl px-5 text-center font-semibold transition-colors aria-disabled:cursor-not-allowed';

export const primaryButton = `${base} bg-primary text-on-primary not-aria-disabled:hover:bg-primary-hover aria-disabled:bg-surface-sunken aria-disabled:text-foreground-muted`;

export const secondaryButton = `${base} border border-border-strong bg-surface-raised text-foreground hover:bg-surface-sunken`;

export const iconButton =
  'tap-target focus-ring inline-flex items-center justify-center rounded-xl text-foreground transition-colors not-aria-disabled:hover:bg-primary-subtle not-aria-disabled:hover:text-on-primary-subtle aria-disabled:cursor-not-allowed aria-disabled:opacity-40';
