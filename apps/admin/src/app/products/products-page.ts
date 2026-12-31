import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, inject, input, linkedSignal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';
import type { AdminProductList, AdminProductRow } from '@eshop/shared-types';
import { AuthService } from '../auth/auth.service';
import { API_URL } from '../core/api-url';
import { errorMessage } from '../core/error-message';
import { ListParams, PAGE_SIZE, toApiParams } from '../core/list-params';
import { PricePipe } from '../core/price-pipe';
import { ErrorNotice } from '../ui/error-notice';
import { ListFilters } from '../ui/list-filters';
import { StatusBadge } from '../ui/status-badge';
import { PRODUCT_STATUS_OPTIONS, PRODUCT_STATUSES } from './product-status';

@Component({
  selector: 'admin-products-page',
  imports: [
    DatePipe,
    ErrorNotice,
    ListFilters,
    MatButtonModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatTableModule,
    PricePipe,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './products-page.html',
})
export class ProductsPage {
  private readonly router = inject(Router);
  private readonly apiUrl = inject(API_URL);
  protected readonly auth = inject(AuthService);

  // From the page address, so that a filtered list can be bookmarked.
  readonly q = input<string>();
  readonly status = input<string>();
  readonly page = input<string>();

  protected readonly products = httpResource<AdminProductList>(() => ({
    url: `${this.apiUrl}/admin/products`,
    params: toApiParams({
      q: this.q(),
      status: this.status(),
      page: this.page(),
    }),
  }));

  // Keeps the last page on screen while the next one loads.
  protected readonly list = linkedSignal<
    AdminProductList | undefined,
    AdminProductList | undefined
  >({
    source: () =>
      this.products.hasValue() ? this.products.value() : undefined,
    computation: (next, previous) => next ?? previous?.value,
  });

  protected readonly pageSize = PAGE_SIZE;
  protected readonly columns = [
    'name',
    'category',
    'status',
    'variants',
    'available',
    'price',
    'updated',
  ];
  protected readonly statusOptions = PRODUCT_STATUS_OPTIONS;
  protected readonly errorMessage = errorMessage;

  // Table rows have no type in the template, so the lookup is typed here.
  protected statusOf(product: AdminProductRow) {
    return PRODUCT_STATUSES[product.status];
  }

  protected applyFilters(filters: ListParams): void {
    void this.router.navigate(['/products'], { queryParams: filters });
  }

  protected changePage(event: PageEvent): void {
    void this.router.navigate(['/products'], {
      queryParams: { page: event.pageIndex + 1 },
      queryParamsHandling: 'merge',
    });
  }
}
