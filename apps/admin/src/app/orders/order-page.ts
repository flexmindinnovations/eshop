import { DatePipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import type { AdminOrder } from '@eshop/shared-types';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { API_URL } from '../core/api-url';
import { errorMessage } from '../core/error-message';
import { PricePipe } from '../core/price-pipe';
import { ConfirmDialog, ConfirmDialogData } from '../ui/confirm-dialog';
import { ErrorNotice } from '../ui/error-notice';
import { StatusBadge } from '../ui/status-badge';
import { ORDER_STATUSES, PAYMENT_STATUSES } from './order-status';

type OrderAction = 'ship' | 'deliver' | 'cancel';

const DONE_MESSAGES: Record<OrderAction, string> = {
  ship: 'Order marked as shipped',
  deliver: 'Order marked as delivered',
  cancel: 'Order cancelled',
};

/** Address fields in the order they are written on a parcel. Others follow after them. */
const ADDRESS_FIELDS = [
  'name',
  'full_name',
  'line1',
  'line2',
  'landmark',
  'city',
  'state',
  'pincode',
];

@Component({
  selector: 'admin-order-page',
  imports: [
    DatePipe,
    ErrorNotice,
    MatButtonModule,
    MatProgressBarModule,
    PricePipe,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './order-page.html',
})
export class OrderPage {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly auth = inject(AuthService);

  /** From the page address. */
  readonly id = input.required<string>();

  protected readonly order = httpResource<AdminOrder>(
    () => `${this.apiUrl}/admin/orders/${encodeURIComponent(this.id())}`,
  );

  protected readonly isSaving = signal(false);
  protected readonly actionError = signal('');
  protected readonly statuses = ORDER_STATUSES;
  protected readonly paymentStatuses = PAYMENT_STATUSES;
  protected readonly errorMessage = errorMessage;

  protected readonly addressLines = computed(() => {
    if (!this.order.hasValue()) {
      return [];
    }
    const address = this.order.value().shipping_address;
    const otherFields = Object.keys(address).filter(
      (field) => !ADDRESS_FIELDS.includes(field),
    );
    return [...ADDRESS_FIELDS, ...otherFields]
      .map((field) => address[field])
      .filter((line) => Boolean(line));
  });

  protected async ship(): Promise<void> {
    await this.confirmAndRun('ship', {
      title: 'Mark as shipped?',
      message:
        'The units leave your stock count and the customer is told by email. This cannot be undone.',
      confirmLabel: 'Mark as shipped',
      cancelLabel: 'Not yet',
    });
  }

  protected async deliver(): Promise<void> {
    await this.confirmAndRun('deliver', {
      title: 'Mark as delivered?',
      message: 'The customer is told by email. This cannot be undone.',
      confirmLabel: 'Mark as delivered',
      cancelLabel: 'Not yet',
    });
  }

  protected async cancel(isPaid: boolean): Promise<void> {
    await this.confirmAndRun('cancel', {
      title: 'Cancel this order?',
      message: isPaid
        ? 'The units go back on sale and the full amount is refunded through Razorpay. This cannot be undone.'
        : 'The units go back on sale. This cannot be undone.',
      confirmLabel: isPaid ? 'Cancel and refund' : 'Cancel order',
      cancelLabel: 'Keep order',
    });
  }

  private async confirmAndRun(
    action: OrderAction,
    question: ConfirmDialogData,
  ): Promise<void> {
    const dialogRef = this.dialog.open(ConfirmDialog, { data: question });
    const isConfirmed = await firstValueFrom(dialogRef.afterClosed());
    if (isConfirmed !== true) {
      return;
    }

    this.isSaving.set(true);
    this.actionError.set('');
    try {
      const updated = await firstValueFrom(
        this.http.post<AdminOrder>(
          `${this.apiUrl}/admin/orders/${this.id()}/${action}`,
          null,
        ),
      );
      this.order.set(updated);
      this.snackBar.open(DONE_MESSAGES[action], undefined, { duration: 4000 });
    } catch (error) {
      this.actionError.set(errorMessage(error));
      // The order may have changed in the meantime, for example through a payment.
      this.order.reload();
    } finally {
      this.isSaving.set(false);
    }
  }
}
