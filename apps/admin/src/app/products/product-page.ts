import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import type {
  AdminProduct,
  AdminVariant,
  ProductInput,
  ProductMediaItem,
} from '@eshop/shared-types';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { API_URL } from '../core/api-url';
import { errorMessage } from '../core/error-message';
import { PricePipe } from '../core/price-pipe';
import { ErrorNotice } from '../ui/error-notice';
import { StatusBadge } from '../ui/status-badge';
import { ProductForm } from './product-form';
import { ProductMedia } from './product-media';
import { PRODUCT_STATUSES } from './product-status';
import { VariantDialog, VariantDialogData } from './variant-dialog';

@Component({
  selector: 'admin-product-page',
  imports: [
    ErrorNotice,
    MatButtonModule,
    MatProgressBarModule,
    MatTableModule,
    PricePipe,
    ProductForm,
    ProductMedia,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './product-page.html',
})
export class ProductPage {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly auth = inject(AuthService);

  /** From the page address. */
  readonly id = input.required<string>();

  protected readonly product = httpResource<AdminProduct>(
    () => `${this.apiUrl}/admin/products/${encodeURIComponent(this.id())}`,
  );

  protected readonly statuses = PRODUCT_STATUSES;
  protected readonly errorMessage = errorMessage;
  protected readonly columns = computed(() => {
    const columns = ['name', 'sku', 'price', 'available', 'status'];
    return this.auth.isAdmin() ? [...columns, 'actions'] : columns;
  });

  /** On sale, but with nothing a shopper could buy. */
  protected readonly isHiddenFromStore = computed(() => {
    if (!this.product.hasValue()) {
      return false;
    }
    const product = this.product.value();
    return (
      product.status === 'ACTIVE' &&
      !product.variants.some((variant) => variant.is_active)
    );
  });

  protected readonly update = async (data: ProductInput): Promise<void> => {
    const product = await firstValueFrom(
      this.http.put<AdminProduct>(
        `${this.apiUrl}/admin/products/${this.id()}`,
        data,
      ),
    );
    this.product.set(product);
    this.snackBar.open('Product saved', undefined, { duration: 4000 });
  };

  protected updateMedia(media: ProductMediaItem[]): void {
    // Only the media, so that unsaved changes in the product form are kept.
    this.product.update((current) => current && { ...current, media });
  }

  protected async editVariant(variant: AdminVariant | null): Promise<void> {
    const dialogRef = this.dialog.open<
      VariantDialog,
      VariantDialogData,
      AdminProduct
    >(VariantDialog, {
      data: { productId: this.id(), variant },
      width: '36rem',
    });
    const product = await firstValueFrom(dialogRef.afterClosed());
    if (product === undefined) {
      return;
    }
    // Only the variants, so that unsaved changes in the product form are kept.
    this.product.update(
      (current) => current && { ...current, variants: product.variants },
    );
    this.snackBar.open('Variant saved', undefined, { duration: 4000 });
  }
}
