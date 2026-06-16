import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map, take } from 'rxjs/operators';

/**
 * Permite acesso apenas a usuários com role 'admin' ou 'operador'.
 * Redireciona para /auth/login se não autorizado.
 */
export const roleGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router      = inject(Router);

  return authService.isAdminOrOperador().pipe(
    take(1),
    map(ok => ok ? true : router.createUrlTree(['/auth/login']))
  );
};
