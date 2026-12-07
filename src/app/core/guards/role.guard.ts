import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { Perfil } from '../models';

/**
 * RoleGuard (RF-043): confere se o perfil do usuario esta na lista data.perfis da rota.
 * Ex: { path: 'fornecedores', data: { perfis: ['ADMIN','GERENTE'] }, canActivate: [roleGuard] }
 * Assim: cliente nao entra no admin e cozinheiro nao entra em fornecedores.
 */
export const roleGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.token || !auth.logado()) {
    return router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });
  }
  const perfis = (route.data['perfis'] ?? []) as Perfil[];
  if (perfis.length === 0 || auth.temPerfil(...perfis)) return true;

  inject(ToastService).warning('Seu perfil nao tem acesso a essa area');
  return router.createUrlTree([auth.rotaInicial()]);
};
