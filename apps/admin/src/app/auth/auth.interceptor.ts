import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { API_URL } from '../core/api-url';
import { AuthService, IS_AUTH_REQUEST } from './auth.service';

/**
 * Adds the access token to API requests. When it has expired, gets a new one and tries once
 * more. When that fails too, returns to the sign-in page.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const apiUrl = inject(API_URL);

  const token = auth.token();
  // Never send the token to any other server.
  if (
    token === null ||
    request.context.get(IS_AUTH_REQUEST) ||
    !request.url.startsWith(`${apiUrl}/`)
  ) {
    return next(request);
  }

  return next(addToken(request, token)).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }
      return from(auth.refresh()).pipe(
        catchError((refreshError: unknown) => {
          // refresh() forgets the user when the session has ended.
          if (auth.user() === null && !router.url.startsWith('/sign-in')) {
            void router.navigate(['/sign-in'], {
              queryParams: { returnTo: router.url },
            });
          }
          return throwError(() => refreshError);
        }),
        switchMap((newToken) => next(addToken(request, newToken))),
      );
    }),
  );
};

function addToken(
  request: HttpRequest<unknown>,
  token: string,
): HttpRequest<unknown> {
  return request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}
