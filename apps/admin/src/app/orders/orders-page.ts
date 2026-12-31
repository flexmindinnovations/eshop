import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, inject, input, linkedSignal } from '@angular/core';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';
import type { AdminOrderList, AdminOrderRow } from '@eshop/shared-types';
import { API_URL } from '../core/api-url';
import { errorMessage } from '../core/error-message';
import { ListParams, PAGE_SIZE, toApiParams } from '../core/list-params';
import { PricePipe } from '../core/price-pipe';
import { ErrorNotice } from '../ui/error-notice';
import { ListFilters } from '../ui/list-filters';
import { StatusBadge } from '../ui/status-badge';
import { ORDER_STATUS_OPTIONS, ORDER_STATUSES } from './order-status';

@Component({
  selector: 'admin-orders-page',
  imports: [
    DatePipe,
    ErrorNotice,
    ListFilters,
    MatPaginatorModule,
    MatProgressBarModule,
    MatTableModule,
    PricePipe,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './orders-page.html',
})
export class OrdersPage {
  private readonly router = inject(Router);
  private readonly apiUrl = inject(API_URL);

  // From the page address, so that a filtered list can be bookmarked.
  readonly q = input<string>();
  readonly status = input<string>();
  readonly page = input<string>();

  protected readonly orders = httpResource<AdminOrderList>(() => ({
    url: `${this.apiUrl}/admin/orders`,
    params: toApiParams({
      q: this.q(),
      status: this.status(),
      page: this.page(),
    }),
  }));

  // Keeps the last page on screen while the next one loads.
  protected readonly list = linkedSignal<
    AdminOrderList | undefined,
    AdminOrderList | undefined
  >({
    source: () => (this.orders.hasValue() ? this.orders.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });

  protected readonly pageSize = PAGE_SIZE;
  protected readonly columns = [
    'number',
    'date',
    'customer',
    'status',
    'items',
    'total',
  ];
  protected readonly statusOptions = ORDER_STATUS_OPTIONS;
  protected readonly errorMessage = errorMessage;

  // Table rows have no type in the template, so the lookup is typed here.
  protected statusOf(order: AdminOrderRow) {
    return ORDER_STATUSES[order.status];
  }

  protected applyFilters(filters: ListParams): void {
    void this.router.navigate(['/orders'], { queryParams: filters });
  }

  protected changePage(event: PageEvent): void {
    void this.router.navigate(['/orders'], {
      queryParams: { page: event.pageIndex + 1 },
      queryParamsHandling: 'merge',
    });
  }
}
