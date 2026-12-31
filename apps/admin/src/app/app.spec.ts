import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appRoutes } from './app.routes';
import { AuthService } from './auth/auth.service';

describe('App', () => {
  it('opens on the sign-in page when nobody is signed in', async () => {
    // Stands in for the API, which refuses a browser without the sign-in cookie.
    const auth = {
      user: () => null,
      refresh: () => Promise.reject(new Error('Nobody is signed in')),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: auth },
        provideHttpClient(),
        provideRouter(appRoutes, withComponentInputBinding()),
      ],
    });
    const harness = await RouterTestingHarness.create('/');

    const heading = harness.fixture.nativeElement.querySelector('h1');
    expect(heading.textContent).toBe('eShop admin');
    expect(harness.fixture.nativeElement.querySelector('nav')).toBeNull();
  });
});
