import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import type { PublishedVersion } from '@eshop/shared-types';
import { StatusBadge } from '../ui/status-badge';

export interface VersionsDialogData {
  /** Newest first. The first one is live. */
  versions: PublishedVersion[];
  canRestore: boolean;
}

/** What was published before. Closes with the version to go back to. */
@Component({
  selector: 'admin-versions-dialog',
  imports: [DatePipe, MatButtonModule, MatDialogModule, StatusBadge],
  template: `
    <h2 mat-dialog-title>Earlier versions</h2>
    <mat-dialog-content>
      <p class="mb-4">
        Going back copies a version into your draft. Shoppers see it after you
        publish.
      </p>
      <ol class="grid gap-2">
        @for (version of data.versions; track version.number) {
          <li
            class="flex min-h-14 flex-wrap items-center justify-between gap-x-4 rounded-lg border border-border px-4 py-1"
          >
            <div>
              <span class="font-medium">
                {{ version.published_at | date: 'd MMM y, h:mm a' }}
              </span>
              <span class="block text-sm text-foreground-muted">
                @if (version.number === 1) {
                  The page the shop started with
                } @else {
                  Published by {{ version.published_by }}
                }
              </span>
            </div>
            @if ($first) {
              <admin-status-badge label="Live" tone="success" />
            } @else if (data.canRestore) {
              <button
                matButton
                type="button"
                [mat-dialog-close]="version"
                [aria-label]="
                  'Go back to this version of ' +
                  (version.published_at | date: 'd MMM y, h:mm a')
                "
              >
                Go back to this
              </button>
            }
          </li>
        }
      </ol>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton type="button" mat-dialog-close>Close</button>
    </mat-dialog-actions>
  `,
})
export class VersionsDialog {
  protected readonly data = inject<VersionsDialogData>(MAT_DIALOG_DATA);
}
