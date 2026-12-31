import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Lets signed-in staff through and sends everyone else to the sign-in page. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.user() !== null) {
    return true;
  }

  // After a page reload the token is still there, but it has to be checked again.
  const token = auth.token();
  if (token !== null) {
    try {
      await auth.signIn(token);
      return true;
    } catch {
      // Fall through to the sign-in page.
    }
  }
  return router.createUrlTree(['/sign-in'], {
    queryParams: { returnTo: state.url },
  });
};
