import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { SignedInResponse } from '@eshop/shared-types';
import { API_URL } from '../core/api-url';
import { authGuard } from './auth.guard';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

@Component({ template: '' })
class EmptyPage {}

const LOGIN_URL = 'http://api.test/auth/admin/login';
const REFRESH_URL = 'http://api.test/auth/admin/refresh';
const LOGOUT_URL = 'http://api.test/auth/admin/logout';
const ORDERS_URL = 'http://api.test/admin/orders';
const UNAUTHORIZED = { status: 401, statusText: 'Unauthorized' };

function signedIn(token: string): SignedInResponse {
  return {
    access_token: token,
    expires_in_seconds: 900,
    user: {
      id: '1',
      email: 'asha@example.com',
      full_name: 'Asha',
      phone: null,
      role: 'STAFF',
      is_email_verified: true,
    },
  };
}

/** Lets waiting promises continue, so that the next request is sent. */
function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}

describe('sign-in', () => {
  let backend: HttpTestingController;
  let auth: AuthService;
  let http: HttpClient;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: API_URL, useValue: 'http://api.test' },
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'sign-in', component: EmptyPage },
          { path: 'orders', component: EmptyPage, canActivate: [authGuard] },
        ]),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
  });

  async function signIn(): Promise<void> {
    const done = auth.signIn({ email: 'asha@example.com', password: 'secret' });
    const login = backend.expectOne(LOGIN_URL);
    expect(login.request.withCredentials).toBe(true);
    login.flush(signedIn('first'));
    await done;
  }

  it('keeps the user and the role', async () => {
    await signIn();
    expect(auth.user()?.name).toBe('Asha');
    expect(auth.isAdmin()).toBe(false);
  });

  it('stays signed out after a wrong password', async () => {
    const done = auth.signIn({ email: 'asha@example.com', password: 'wrong' });
    backend.expectOne(LOGIN_URL).flush(null, UNAUTHORIZED);
    await expect(done).rejects.toBeDefined();
    expect(auth.user()).toBeNull();
  });

  it('sends visitors to the sign-in page', async () => {
    const router = TestBed.inject(Router);
    const navigation = router.navigateByUrl('/orders?status=PAID');
    await settle();
    backend.expectOne(REFRESH_URL).flush(null, UNAUTHORIZED);
    await navigation;
    expect(router.url).toBe('/sign-in?returnTo=%2Forders%3Fstatus%3DPAID');
  });

  it('is still signed in after a page reload', async () => {
    const router = TestBed.inject(Router);
    const navigation = router.navigateByUrl('/orders');
    await settle();
    backend.expectOne(REFRESH_URL).flush(signedIn('new'));
    await navigation;
    expect(router.url).toBe('/orders');
  });

  it('never sends the token to another server', async () => {
    await signIn();
    http.get('http://api.test.evil.example/x').subscribe();
    const request = backend.expectOne('http://api.test.evil.example/x');
    expect(request.request.headers.has('Authorization')).toBe(false);
  });

  it('replaces an expired token once for parallel requests', async () => {
    await signIn();
    const answers: unknown[] = [];
    http.get(ORDERS_URL).subscribe((answer) => answers.push(answer));
    http.get(ORDERS_URL).subscribe((answer) => answers.push(answer));
    for (const request of backend.match(ORDERS_URL)) {
      expect(request.request.headers.get('Authorization')).toBe('Bearer first');
      request.flush(null, UNAUTHORIZED);
    }
    backend.expectOne(REFRESH_URL).flush(signedIn('second'));
    await settle();

    const retries = backend.match(ORDERS_URL);
    expect(retries.length).toBe(2);
    for (const retry of retries) {
      expect(retry.request.headers.get('Authorization')).toBe('Bearer second');
      retry.flush('orders');
    }
    expect(answers).toEqual(['orders', 'orders']);
  });

  it('returns to the sign-in page when the session has ended', async () => {
    await signIn();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/orders');
    http.get(ORDERS_URL).subscribe({ error: () => undefined });
    backend.expectOne(ORDERS_URL).flush(null, UNAUTHORIZED);
    backend.expectOne(REFRESH_URL).flush(null, UNAUTHORIZED);
    await settle();
    expect(auth.user()).toBeNull();
    expect(router.url).toBe('/sign-in?returnTo=%2Forders');
  });

  it('stays signed in when signing out did not reach the API', async () => {
    await signIn();
    const failed = auth.signOut();
    backend.expectOne(LOGOUT_URL).error(new ProgressEvent('error'));
    await expect(failed).rejects.toBeDefined();
    expect(auth.user()).not.toBeNull();

    const done = auth.signOut();
    backend.expectOne(LOGOUT_URL).flush(null);
    await done;
    expect(auth.token()).toBeNull();
  });
});
