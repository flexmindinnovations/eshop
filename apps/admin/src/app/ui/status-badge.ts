import { Component, computed, input } from '@angular/core';

export type BadgeTone = 'success' | 'warning' | 'info' | 'danger' | 'neutral';

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning',
  info: 'bg-info-subtle text-info',
  danger: 'bg-danger-subtle text-danger',
  neutral: 'bg-surface-sunken text-foreground',
};

/** A small label. The text carries the meaning, the colour only supports it. */
@Component({
  selector: 'admin-status-badge',
  template: `
    <span
      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap"
      [class]="toneClasses()"
      ><span aria-hidden="true" class="size-1.5 rounded-full bg-current"></span
      >{{ label() }}</span
    >
  `,
})
export class StatusBadge {
  readonly label = input.required<string>();
  readonly tone = input.required<BadgeTone>();

  protected readonly toneClasses = computed(() => TONE_CLASSES[this.tone()]);
}
