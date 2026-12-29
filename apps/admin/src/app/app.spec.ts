import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appRoutes } from './app.routes';

describe('App', () => {
  it('opens on the sign-in page when nobody is signed in', async () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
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
