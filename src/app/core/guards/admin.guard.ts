import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { filter, take, switchMap, map } from 'rxjs/operators';

export const adminGuard: CanActivateFn = (
  _route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot
) => {
  const authService = inject(AuthService);
  const router      = inject(Router);

  return authService.currentUser$.pipe(
    filter((u) => u !== undefined),
    take(1),
    switchMap((u) => {
      if (!u) {
        return [router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } })];
      }
      return authService.isAdmin().pipe(
        take(1),
        map(isAdmin => isAdmin ? true : router.createUrlTree(['/home']))
      );
    })
  );
};
