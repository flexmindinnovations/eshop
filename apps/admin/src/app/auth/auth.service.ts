import {
  HttpClient,
  HttpContext,
  HttpContextToken,
  HttpErrorResponse,
} from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import type {
  LoginRequest,
  SignedInResponse,
  StaffUser,
} from '@eshop/shared-types';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../core/api-url';

/** Marks the requests that sign in and out. The interceptor leaves them alone. */
export const IS_AUTH_REQUEST = new HttpContextToken<boolean>(() => false);

/**
 * Holds the access token and the signed-in staff user.
 *
 * The token stays in memory. After a reload, refresh() gets a new one for the sign-in cookie,
 * which scripts cannot read.
 */
@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly authUrl = `${inject(API_URL)}/auth/admin`;

  private readonly currentToken = signal<string | null>(null);
  private readonly currentUser = signal<StaffUser | null>(null);
  private runningRefresh: Promise<string> | null = null;

  readonly token = this.currentToken.asReadonly();
  readonly user = this.currentUser.asReadonly();
  // Only hides buttons. The API checks the role again on every request.
  readonly isAdmin = computed(() => this.currentUser()?.role === 'ADMIN');

  async signIn(body: LoginRequest): Promise<void> {
    this.acceptSignIn(await this.post<SignedInResponse>('login', body));
  }

  /** Gets a new token. Parallel calls share one request. Throws when nobody is signed in. */
  refresh(): Promise<string> {
    this.runningRefresh ??= this.requestNewToken().finally(() => {
      this.runningRefresh = null;
    });
    return this.runningRefresh;
  }

  /** Throws when the API cannot be reached, because the cookie would then still work. */
  async signOut(): Promise<void> {
    await this.post<null>('logout', null);
    this.forgetSignIn();
  }

  private async requestNewToken(): Promise<string> {
    try {
      const response = await this.post<SignedInResponse>('refresh', null);
      this.acceptSignIn(response);
      return response.access_token;
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        this.forgetSignIn();
      }
      throw error;
    }
  }

  private post<ResponseBody>(
    action: 'login' | 'refresh' | 'logout',
    body: LoginRequest | null,
  ): Promise<ResponseBody> {
    return firstValueFrom(
      this.http.post<ResponseBody>(`${this.authUrl}/${action}`, body, {
        // Sends and accepts the sign-in cookie.
        withCredentials: true,
        context: new HttpContext().set(IS_AUTH_REQUEST, true),
      }),
    );
  }

  private acceptSignIn(response: SignedInResponse): void {
    this.currentToken.set(response.access_token);
    this.currentUser.set({
      name: response.user.full_name,
      role: response.user.role,
    });
  }

  private forgetSignIn(): void {
    this.currentToken.set(null);
    this.currentUser.set(null);
  }
}
