import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import {
  LucideLayoutTemplate,
  LucideLogOut,
  LucidePackage,
  LucideReceiptIndianRupee,
  LucideWarehouse,
} from '@lucide/angular';
import { AuthService } from '../auth/auth.service';
import { errorMessage } from '../core/error-message';

/** The header and navigation around every signed-in page. */
@Component({
  selector: 'admin-shell',
  imports: [
    LucideLayoutTemplate,
    LucideLogOut,
    LucidePackage,
    LucideReceiptIndianRupee,
    LucideWarehouse,
    MatButtonModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  templateUrl: './shell.html',
})
export class Shell {
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly auth = inject(AuthService);

  protected async signOut(): Promise<void> {
    try {
      await this.auth.signOut();
    } catch (error) {
      // Still signed in, because the API did not end the session.
      this.snackBar.open(errorMessage(error), 'Close', { duration: 6000 });
      return;
    }
    await this.router.navigate(['/sign-in']);
  }

  // A plain #main link would reload the page, because of <base href="/">.
  protected skipToContent(event: Event, main: HTMLElement): void {
    event.preventDefault();
    main.focus();
  }
}
