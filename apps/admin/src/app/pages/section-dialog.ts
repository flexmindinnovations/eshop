import { Component, computed, inject, signal } from '@angular/core';
import {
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
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import type {
  AdminCategory,
  PageProduct,
  PageSection,
} from '@eshop/shared-types';
import { ErrorNotice } from '../ui/error-notice';
import { ProductPicker } from './product-picker';
import {
  getSectionType,
  PRODUCT_SOURCES,
  SectionType,
  STAGE_COLOURS,
} from './section-types';
import {
  newSectionValues,
  readAmounts,
  SectionValues,
  toSection,
  toSectionValues,
} from './section-values';

export interface SectionDialogData {
  type: SectionType;
  /** Null to add a new section. */
  section: PageSection | null;
  products: PageProduct[];
  categories: AdminCategory[];
}

const MAX_ROW_PRODUCTS = 24;

/** The settings of one section. Closes with the section, which the page then saves. */
@Component({
  selector: 'admin-section-dialog',
  imports: [
    ErrorNotice,
    FormField,
    FormRoot,
    MatButtonModule,
    MatDialogModule,
    MatInputModule,
    MatRadioModule,
    MatSelectModule,
    ProductPicker,
  ],
  templateUrl: './section-dialog.html',
})
export class SectionDialog {
  private readonly dialogRef =
    inject<MatDialogRef<SectionDialog, PageSection>>(MatDialogRef);
  protected readonly data = inject<SectionDialogData>(MAT_DIALOG_DATA);

  protected readonly type = this.data.type;
  protected readonly typeInfo = getSectionType(this.type);
  protected readonly sources = PRODUCT_SOURCES;
  protected readonly colours = STAGE_COLOURS;
  protected readonly maxProducts =
    this.type === 'promo_band' ? 1 : MAX_ROW_PRODUCTS;
  protected readonly error = signal('');

  protected readonly values = signal<SectionValues>(
    this.data.section === null
      ? newSectionValues(this.type)
      : toSectionValues(this.data.section, this.data.products),
  );

  // Shoppers cannot see the hidden ones. The current choice stays in the list.
  protected readonly categoryOptions = computed(() =>
    this.data.categories.filter(
      (category) =>
        category.is_active || category.slug === this.values().categorySlug,
    ),
  );

  protected readonly sectionForm = form(
    this.values,
    (path) => {
      required(path.title);
      pattern(path.title, /\S/);
      maxLength(path.title, 60);
      maxLength(path.text, 160);
      if (this.type === 'promo_band') {
        required(path.buttonLabel);
        pattern(path.buttonLabel, /\S/);
        maxLength(path.buttonLabel, 30);
      }
      if (this.type === 'product_row') {
        validate(path.categorySlug, ({ value, valueOf }) =>
          valueOf(path.source) === 'category' && value() === ''
            ? { kind: 'category' }
            : undefined,
        );
      }
      if (this.type === 'budget_links') {
        validate(path.amounts, ({ value }) =>
          readAmounts(value()) === null ? { kind: 'amounts' } : undefined,
        );
      }
    },
    { submission: { action: async () => this.finish() } },
  );

  protected setProducts(products: PageProduct[]): void {
    this.error.set('');
    this.values.update((values) => ({ ...values, products }));
  }

  private finish(): void {
    const values = this.values();
    if (
      this.type === 'product_row' &&
      values.source === 'picked' &&
      values.products.length === 0
    ) {
      this.error.set('Choose at least one product.');
      return;
    }
    const { section } = this.data;
    this.dialogRef.close(
      toSection(
        this.type,
        values,
        section?.id ?? crypto.randomUUID(),
        section?.is_visible ?? true,
      ),
    );
  }
}
