import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import {
  form,
  FormField,
  FormRoot,
  pattern,
  required,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import type { InventoryRow, StockAdjustment } from '@eshop/shared-types';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../core/api-url';
import { errorMessage } from '../core/error-message';
import { ErrorNotice } from '../ui/error-notice';

/** Adds or removes units of one variant. Closes with the updated row when saved. */
@Component({
  selector: 'admin-adjust-stock-dialog',
  imports: [
    ErrorNotice,
    FormField,
    FormRoot,
    MatButtonModule,
    MatDialogModule,
    MatInputModule,
    MatRadioModule,
  ],
  template: `
    <h2 mat-dialog-title>Adjust stock</h2>
    <form [formRoot]="stockForm">
      <mat-dialog-content>
        <div class="grid gap-4">
          <p>
            {{ row.product_name }}, {{ row.variant_name }} ({{ row.sku }}).
            {{ row.quantity_on_hand }} in the warehouse,
            {{ row.quantity_reserved }} held for orders.
          </p>

          <mat-radio-group
            aria-label="Add or remove units"
            [formField]="stockForm.direction"
          >
            <mat-radio-button value="add">Add</mat-radio-button>
            <mat-radio-button value="remove">Remove</mat-radio-button>
          </mat-radio-group>

          <mat-form-field>
            <mat-label>Units</mat-label>
            <input
              matInput
              inputmode="numeric"
              autocomplete="off"
              [formField]="stockForm.units"
            />
            <mat-hint>{{ preview() }}</mat-hint>
            <mat-error>Enter a whole number from 1 to 99999</mat-error>
          </mat-form-field>

          @if (error(); as message) {
            <admin-error-notice [message]="message" />
          }
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close>Cancel</button>
        <button
          matButton="filled"
          type="submit"
          [disabled]="stockForm().submitting()"
        >
          Save
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export class AdjustStockDialog {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly dialogRef = inject(MatDialogRef<AdjustStockDialog>);
  protected readonly row = inject<InventoryRow>(MAT_DIALOG_DATA);

  protected readonly error = signal('');
  protected readonly stockForm = form(
    signal({ direction: 'add', units: '' }),
    (path) => {
      required(path.units);
      pattern(path.units, /^[1-9]\d{0,4}$/);
    },
    { submission: { action: () => this.save() } },
  );

  private readonly change = computed(() => {
    const units = Number(this.stockForm.units().value());
    return this.stockForm.direction().value() === 'remove' ? -units : units;
  });

  protected readonly preview = computed(() => {
    const units = this.stockForm.units();
    if (units.value() === '' || units.invalid()) {
      return '';
    }
    return `New warehouse count: ${this.row.quantity_on_hand + this.change()}`;
  });

  private async save(): Promise<void> {
    this.error.set('');
    const adjustment: StockAdjustment = { change: this.change() };
    try {
      const updated = await firstValueFrom(
        this.http.post<InventoryRow>(
          `${this.apiUrl}/admin/inventory/${this.row.variant_id}/adjustments`,
          adjustment,
        ),
      );
      this.dialogRef.close(updated);
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }
}
