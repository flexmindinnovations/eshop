import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import {
  applyEach,
  form,
  FormField,
  FormRoot,
  maxLength,
  pattern,
  required,
  validate,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import type { AdminProduct, AdminVariant } from '@eshop/shared-types';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../core/api-url';
import { errorMessage } from '../core/error-message';
import { rupeesToPaise } from '../core/money';
import { ErrorNotice } from '../ui/error-notice';
import {
  findOptionProblem,
  toFormValues,
  toVariantInput,
  VariantValues,
} from './variant-values';

export interface VariantDialogData {
  productId: string;
  /** Null to add a new variant. */
  variant: AdminVariant | null;
}

const MAX_OPTIONS = 5;

/** Adds or edits one variant. Closes with the updated product when saved. */
@Component({
  selector: 'admin-variant-dialog',
  imports: [
    ErrorNotice,
    FormField,
    FormRoot,
    MatButtonModule,
    MatDialogModule,
    MatInputModule,
    MatSlideToggleModule,
  ],
  templateUrl: './variant-dialog.html',
})
export class VariantDialog {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly dialogRef = inject(MatDialogRef<VariantDialog>);
  protected readonly data = inject<VariantDialogData>(MAT_DIALOG_DATA);

  protected readonly maxOptions = MAX_OPTIONS;
  protected readonly error = signal('');
  protected readonly values = signal<VariantValues>(
    toFormValues(this.data.variant),
  );

  protected readonly variantForm = form(
    this.values,
    (path) => {
      required(path.sku);
      pattern(path.sku, /\S/);
      maxLength(path.sku, 64);
      applyEach(path.options, (option) => {
        maxLength(option.name, 60);
        maxLength(option.value, 60);
      });
      validate(path.price, ({ value }) => {
        const paise = rupeesToPaise(value());
        return paise === null || paise === 0 ? { kind: 'price' } : undefined;
      });
      validate(path.earlierPrice, ({ value, valueOf }) => {
        if (value().trim() === '') {
          return undefined;
        }
        const earlier = rupeesToPaise(value());
        const current = rupeesToPaise(valueOf(path.price)) ?? 0;
        return earlier === null || earlier <= current
          ? { kind: 'earlierPrice' }
          : undefined;
      });
    },
    { submission: { action: () => this.save() } },
  );

  protected addOption(): void {
    this.values.update((values) => ({
      ...values,
      options: [...values.options, { name: '', value: '' }],
    }));
  }

  protected removeOption(index: number): void {
    this.values.update((values) => ({
      ...values,
      options: values.options.filter((_, position) => position !== index),
    }));
  }

  private async save(): Promise<void> {
    const optionProblem = findOptionProblem(this.values().options);
    this.error.set(optionProblem ?? '');
    if (optionProblem !== null) {
      return;
    }

    const input = toVariantInput(this.values());
    const variant = this.data.variant;
    try {
      const request =
        variant === null
          ? this.http.post<AdminProduct>(
              `${this.apiUrl}/admin/products/${this.data.productId}/variants`,
              input,
            )
          : this.http.put<AdminProduct>(
              `${this.apiUrl}/admin/variants/${variant.id}`,
              input,
            );
      this.dialogRef.close(await firstValueFrom(request));
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }
}
