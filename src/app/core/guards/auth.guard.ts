import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { AuthService } from '../services/auth.service';
import { firstValueFrom } from 'rxjs';

export const authGuard: CanActivateFn = (
  _route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot
) => {
  const auth = inject(Auth);
  const authService = inject(AuthService);
  const router = inject(Router);

  return auth.authStateReady().then(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      return router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });
    }
    // Verifica se o usuário tem perfil de cliente (users collection)
    // Entregadores sem perfil de cliente não entram na área do cliente
    const userData = await firstValueFrom(authService.getUserData(currentUser.uid));
    if (!userData) {
      return router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });
    }
    return true;
  }).catch(() => {
    return router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });
  });
};
