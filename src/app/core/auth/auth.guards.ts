// core/auth/auth.guards.ts
// Route guards. Each one waits for Firebase to restore the session before deciding.
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Private pages: signed in AND email verified. */
export const authGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  await authService.ready;

  if (!authService.user()) {
    return router.createUrlTree(['/login']);
  }
  return authService.isEmailVerified() ? true : router.createUrlTree(['/verify-email']);
};

/** Login, register, forgot password: only for people who are not signed in. */
export const guestGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  await authService.ready;

  return authService.user() ? router.createUrlTree(['/']) : true;
};

/** Verify-email page: only for a signed-in user whose email is not verified yet. */
export const verifyEmailGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  await authService.ready;

  if (!authService.user()) {
    return router.createUrlTree(['/login']);
  }
  return authService.isEmailVerified() ? router.createUrlTree(['/']) : true;
};