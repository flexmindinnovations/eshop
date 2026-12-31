import { httpResource } from '@angular/common/http';
import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import {
  disabled,
  form,
  FormField,
  FormRoot,
  maxLength,
  pattern,
  required,
} from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import type {
  AdminCategory,
  AdminProduct,
  ProductInput,
} from '@eshop/shared-types';
import { AuthService } from '../auth/auth.service';
import { API_URL } from '../core/api-url';
import { errorMessage } from '../core/error-message';
import { ErrorNotice } from '../ui/error-notice';
import { PRODUCT_STATUS_OPTIONS } from './product-status';
import { slugFromName } from './slug';

/** The fields of a product itself. Its prices and SKUs belong to the variants. */
@Component({
  selector: 'admin-product-form',
  imports: [
    ErrorNotice,
    FormField,
    FormRoot,
    MatButtonModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './product-form.html',
})
export class ProductForm {
  private readonly apiUrl = inject(API_URL);
  protected readonly auth = inject(AuthService);

  /** The product to edit. Leave it out for a new one. */
  readonly product = input<AdminProduct>();
  /** Sends the values to the API. Its error, if any, is shown under the form. */
  readonly save = input.required<(data: ProductInput) => Promise<void>>();

  protected readonly categories = httpResource<AdminCategory[]>(
    () => `${this.apiUrl}/admin/categories`,
  );
  protected readonly categoryOptions = computed(() =>
    this.categories.hasValue() ? this.categories.value() : [],
  );

  protected readonly statusOptions = PRODUCT_STATUS_OPTIONS;
  protected readonly errorMessage = errorMessage;
  protected readonly error = signal('');

  private readonly values = linkedSignal<ProductInput>(() => {
    const product = this.product();
    return {
      name: product?.name ?? '',
      slug: product?.slug ?? '',
      brand: product?.brand ?? '',
      category_id: product?.category_id ?? '',
      status: product?.status ?? 'DRAFT',
      description: product?.description ?? '',
    };
  });

  protected readonly productForm = form(
    this.values,
    (path) => {
      disabled(path, () => !this.auth.isAdmin());
      required(path.name);
      pattern(path.name, /\S/);
      maxLength(path.name, 200);
      required(path.slug);
      pattern(path.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
      maxLength(path.slug, 220);
      required(path.brand);
      pattern(path.brand, /\S/);
      maxLength(path.brand, 120);
      required(path.category_id);
      maxLength(path.description, 10_000);
    },
    { submission: { action: () => this.submit() } },
  );

  /** Fills in the web address of a new product when the name is done. */
  protected suggestSlug(): void {
    const slug = this.productForm.slug();
    if (this.product() === undefined && slug.value() === '') {
      slug.value.set(slugFromName(this.productForm.name().value()));
    }
  }

  private async submit(): Promise<void> {
    this.error.set('');
    try {
      await this.save()(this.values());
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }
}
