import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import type { StaffUser } from '@eshop/shared-types';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../core/api-url';

const STORAGE_KEY = 'eshop-admin-token';

/**
 * Holds the access token and the signed-in staff user.
 *
 * THE LOGIN PROVIDER PLUGS IN HERE. Today the token is typed in on the sign-in page. With Clerk
 * or our own login, the provider supplies it instead: call signIn() with that token. The
 * interceptor, the guard and every page stay the same.
 */
@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  // sessionStorage forgets the token when the browser tab closes.
  private readonly currentToken = signal(sessionStorage.getItem(STORAGE_KEY));
  private readonly currentUser = signal<StaffUser | null>(null);

  readonly token = this.currentToken.asReadonly();
  readonly user = this.currentUser.asReadonly();
  // Only hides buttons. The API checks the role again on every request.
  readonly isAdmin = computed(() => this.currentUser()?.role === 'ADMIN');

  /** Checks the token with the API. Throws, and forgets the token, when it is refused. */
  async signIn(token: string): Promise<void> {
    this.currentToken.set(token);
    try {
      const user = await firstValueFrom(
        this.http.get<StaffUser>(`${this.apiUrl}/admin/me`),
      );
      sessionStorage.setItem(STORAGE_KEY, token);
      this.currentUser.set(user);
    } catch (error) {
      this.signOut();
      throw error;
    }
  }

  signOut(): void {
    sessionStorage.removeItem(STORAGE_KEY);
    this.currentToken.set(null);
    this.currentUser.set(null);
  }
}
