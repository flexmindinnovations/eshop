import { Component, inject, input, signal } from '@angular/core';
import {
  email,
  form,
  FormField,
  FormRoot,
  required,
} from '@angular/forms/signals';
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
      <div class="glass-strong w-full max-w-md rounded-xl p-6 sm:p-8">
        <h1 class="text-4xl">eShop admin</h1>
        <p class="mt-1 text-foreground-muted">
          Sign in with your staff account.
        </p>

        <form [formRoot]="signInForm" class="mt-5 grid gap-3">
          <mat-form-field>
            <mat-label>Email address</mat-label>
            <input
              matInput
              type="email"
              autocomplete="username"
              [formField]="signInForm.email"
            />
            <mat-error>Enter your email address</mat-error>
          </mat-form-field>
          <mat-form-field>
            <mat-label>Password</mat-label>
            <input
              matInput
              type="password"
              autocomplete="current-password"
              [formField]="signInForm.password"
            />
            <mat-error>Enter your password</mat-error>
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
    signal({ email: '', password: '' }),
    (path) => {
      required(path.email);
      email(path.email);
      required(path.password);
    },
    { submission: { action: () => this.signIn() } },
  );

  private async signIn(): Promise<void> {
    this.error.set('');
    const values = this.signInForm().value();
    try {
      await this.auth.signIn({
        email: values.email.trim(),
        password: values.password,
      });
    } catch (error) {
      this.error.set(errorMessage(error));
      return;
    }
    // navigateByUrl only opens pages of this app, never another site.
    await this.router.navigateByUrl(this.returnTo() ?? '/');
  }
}
