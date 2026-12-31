import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import {
  LucideLogOut,
  LucidePackage,
  LucideReceiptIndianRupee,
  LucideWarehouse,
} from '@lucide/angular';
import { AuthService } from '../auth/auth.service';

/** The header and navigation around every signed-in page. */
@Component({
  selector: 'admin-shell',
  imports: [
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
  protected readonly auth = inject(AuthService);

  protected async signOut(): Promise<void> {
    this.auth.signOut();
    await this.router.navigate(['/sign-in']);
  }

  // A plain #main link would reload the page, because of <base href="/">.
  protected skipToContent(event: Event, main: HTMLElement): void {
    event.preventDefault();
    main.focus();
  }
}
