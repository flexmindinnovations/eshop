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
import { API_URL } from '../core/api-url';
import { authGuard } from './auth.guard';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

@Component({ template: '' })
class EmptyPage {}

describe('sign-in', () => {
  let backend: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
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
  });

  async function signIn(): Promise<void> {
    const done = auth.signIn('secret');
    const request = backend.expectOne('http://api.test/admin/me');
    expect(request.request.headers.get('Authorization')).toBe('Bearer secret');
    request.flush({ name: 'Asha', role: 'STAFF' });
    await done;
  }

  it('keeps an accepted token and the role', async () => {
    await signIn();
    expect(auth.user()?.name).toBe('Asha');
    expect(auth.isAdmin()).toBe(false);
  });

  it('forgets a refused token', async () => {
    const done = auth.signIn('wrong');
    backend
      .expectOne('http://api.test/admin/me')
      .flush(null, { status: 401, statusText: 'Unauthorized' });

    await expect(done).rejects.toBeDefined();
    expect(auth.token()).toBeNull();
    expect(sessionStorage.length).toBe(0);
  });

  it('sends visitors to the sign-in page', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/orders?status=PAID');
    expect(router.url).toBe('/sign-in?returnTo=%2Forders%3Fstatus%3DPAID');
  });

  it('never sends the token to another server', async () => {
    await signIn();
    TestBed.inject(HttpClient)
      .get('http://api.test.evil.example/x')
      .subscribe();
    const request = backend.expectOne('http://api.test.evil.example/x');
    expect(request.request.headers.has('Authorization')).toBe(false);
  });

  it('signs out when the API stops accepting the token', async () => {
    await signIn();
    TestBed.inject(HttpClient)
      .get('http://api.test/admin/orders')
      .subscribe({ error: () => undefined });
    backend
      .expectOne('http://api.test/admin/orders')
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.user()).toBeNull();
  });
});
