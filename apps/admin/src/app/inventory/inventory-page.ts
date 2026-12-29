import { httpResource } from '@angular/common/http';
import { Component, inject, input, linkedSignal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';
import type { InventoryList, InventoryRow } from '@eshop/shared-types';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../core/api-url';
import { errorMessage } from '../core/error-message';
import { ListParams, PAGE_SIZE, toApiParams } from '../core/list-params';
import { ErrorNotice } from '../ui/error-notice';
import { FilterOption, ListFilters } from '../ui/list-filters';
import { StatusBadge } from '../ui/status-badge';
import { AdjustStockDialog } from './adjust-stock-dialog';

@Component({
  selector: 'admin-inventory-page',
  imports: [
    ErrorNotice,
    ListFilters,
    MatButtonModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatTableModule,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './inventory-page.html',
})
export class InventoryPage {
  private readonly router = inject(Router);
  private readonly apiUrl = inject(API_URL);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  // From the page address, so that a filtered list can be bookmarked.
  readonly q = input<string>();
  readonly level = input<string>();
  readonly page = input<string>();

  protected readonly inventory = httpResource<InventoryList>(() => ({
    url: `${this.apiUrl}/admin/inventory`,
    params: toApiParams({
      q: this.q(),
      level: this.level(),
      page: this.page(),
    }),
  }));

  // Keeps the last page on screen while the next one loads.
  protected readonly list = linkedSignal<
    InventoryList | undefined,
    InventoryList | undefined
  >({
    source: () =>
      this.inventory.hasValue() ? this.inventory.value() : undefined,
    computation: (next, previous) => next ?? previous?.value,
  });

  protected readonly pageSize = PAGE_SIZE;
  protected readonly columns = [
    'product',
    'sku',
    'level',
    'onHand',
    'reserved',
    'available',
    'actions',
  ];
  protected readonly levelOptions: FilterOption[] = [
    { value: 'low', label: 'Low stock' },
    { value: 'out', label: 'Out of stock' },
  ];
  protected readonly errorMessage = errorMessage;

  protected applyFilters(filters: ListParams): void {
    void this.router.navigate(['/inventory'], { queryParams: filters });
  }

  protected changePage(event: PageEvent): void {
    void this.router.navigate(['/inventory'], {
      queryParams: { page: event.pageIndex + 1 },
      queryParamsHandling: 'merge',
    });
  }

  protected async adjustStock(row: InventoryRow): Promise<void> {
    const dialogRef = this.dialog.open<
      AdjustStockDialog,
      InventoryRow,
      InventoryRow
    >(AdjustStockDialog, { data: row, width: '28rem' });

    const updated = await firstValueFrom(dialogRef.afterClosed());
    if (updated === undefined) {
      return;
    }
    // Update the row in place, so it does not vanish from a filtered list mid-task.
    this.list.update(
      (list) =>
        list && {
          ...list,
          items: list.items.map((item) =>
            item.variant_id === updated.variant_id ? updated : item,
          ),
        },
    );
    this.snackBar.open(
      `${updated.sku} now has ${updated.available_quantity} available`,
      undefined,
      { duration: 4000 },
    );
  }
}
