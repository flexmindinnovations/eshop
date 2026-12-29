import { Component, input } from '@angular/core';

/** An error that screen readers announce as soon as it appears. */
@Component({
  selector: 'admin-error-notice',
  template: `
    <p
      role="alert"
      class="rounded-lg border border-danger bg-danger-subtle px-4 py-3 text-danger"
    >
      {{ message() }}
    </p>
  `,
})
export class ErrorNotice {
  readonly message = input.required<string>();
}
