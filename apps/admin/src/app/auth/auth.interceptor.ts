import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_URL } from '../core/api-url';
import { AuthService } from './auth.service';

/** Adds the access token to API requests, and returns to the sign-in page when it expires. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const apiUrl = inject(API_URL);

  const token = auth.token();
  // Never send the token to any other server.
  if (token === null || !request.url.startsWith(`${apiUrl}/`)) {
    return next(request);
  }

  const authorized = request.clone({
    setHeaders: { Authorization: `Bearer ${token}` },
  });
  return next(authorized).pipe(
    catchError((error: unknown) => {
      const isRefused =
        error instanceof HttpErrorResponse && error.status === 401;
      // Without a user, a sign-in is in progress and the sign-in page shows the error.
      if (isRefused && auth.user() !== null) {
        const returnTo = router.url;
        auth.signOut();
        void router.navigate(['/sign-in'], { queryParams: { returnTo } });
      }
      return throwError(() => error);
    }),
  );
};
