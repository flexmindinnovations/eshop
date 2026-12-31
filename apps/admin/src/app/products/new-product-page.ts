import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { AdminProduct, ProductInput } from '@eshop/shared-types';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../core/api-url';
import { ProductForm } from './product-form';

@Component({
  selector: 'admin-new-product-page',
  imports: [ProductForm, RouterLink],
  template: `
    <a
      routerLink="/products"
      class="tap-target inline-flex items-center text-foreground-muted hover:text-foreground hover:underline"
      >All products</a
    >
    <h1 class="text-4xl">New product</h1>
    <p class="mt-2 mb-6 text-foreground-muted">
      After you create it, add its photos, videos and variants with their
      prices.
    </p>
    <div
      class="max-w-3xl rounded-3xl border border-border bg-surface-raised p-6"
    >
      <admin-product-form [save]="create" />
    </div>
  `,
})
export class NewProductPage {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = inject(API_URL);

  protected readonly create = async (data: ProductInput): Promise<void> => {
    const product = await firstValueFrom(
      this.http.post<AdminProduct>(`${this.apiUrl}/admin/products`, data),
    );
    // Replace this page in the history, so that Back does not return to a used form.
    await this.router.navigate(['/products', product.id], { replaceUrl: true });
  };
}
