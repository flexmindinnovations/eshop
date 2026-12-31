import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { errorMessage } from '../core/error-message';
import { ErrorNotice } from '../ui/error-notice';
import { AuthService } from './auth.service';

@Component({
  selector: 'admin-sign-in-page',
  imports: [ErrorNotice, FormField, FormRoot, MatButtonModule, MatInputModule],
  template: `
    <main class="mesh-soft grid min-h-dvh place-items-center px-gutter py-10">
      <div class="glass-strong w-full max-w-md rounded-3xl p-8 sm:p-10">
        <h1 class="text-4xl">eShop admin</h1>
        <p class="mt-2 text-foreground-muted">
          Sign in with the ADMIN_DEV_TOKEN value from the API's .env file. This
          is a stand-in until a login provider is connected.
        </p>

        <form [formRoot]="signInForm" class="mt-6 grid gap-4">
          <mat-form-field>
            <mat-label>Access token</mat-label>
            <input
              matInput
              type="password"
              autocomplete="off"
              [formField]="signInForm.token"
            />
            <mat-error>Enter the access token</mat-error>
          </mat-form-field>

          @if (error(); as message) {
            <admin-error-notice [message]="message" />
          }

          <button
            matButton="filled"
            type="submit"
            [disabled]="signInForm().submitting()"
          >
            Sign in
          </button>
        </form>
      </div>
    </main>
  `,
})
export class SignInPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** The page to open after signing in. Comes from the address. */
  readonly returnTo = input<string>();

  protected readonly error = signal('');
  protected readonly signInForm = form(
    signal({ token: '' }),
    (path) => {
      required(path.token);
    },
    { submission: { action: () => this.signIn() } },
  );

  private async signIn(): Promise<void> {
    this.error.set('');
    try {
      await this.auth.signIn(this.signInForm.token().value().trim());
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        this.error.set(
          'This token was not accepted. Check that ADMIN_DEV_TOKEN is set and restart the API.',
        );
      } else {
        this.error.set(errorMessage(error));
      }
      return;
    }
    // navigateByUrl only opens pages of this app, never another site.
    await this.router.navigateByUrl(this.returnTo() ?? '/');
  }
}
