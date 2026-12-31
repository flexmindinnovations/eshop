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

  // After a page reload the cookie is still there.
  try {
    await auth.refresh();
    return true;
  } catch {
    return router.createUrlTree(['/sign-in'], {
      queryParams: { returnTo: state.url },
    });
  }
};
