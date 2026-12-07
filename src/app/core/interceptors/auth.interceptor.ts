import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { LoadingService } from '../services/loading.service';
import { ToastService } from '../services/toast.service';

/** Marca requisicoes "silenciosas" (ex: atualizacao automatica) que nao mostram a barra de loading. */
export const SILENCIOSO = new HttpContextToken<boolean>(() => false);

/**
 * Interceptor HTTP (RF-042):
 *  1. coloca "Authorization: Bearer <token>" em toda requisicao
 *  2. se a API responder 401 (token ausente/expirado), faz logout e manda para o login
 *  3. controla a barra de loading global
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);
  const loading = inject(LoadingService);

  const token = auth.token;
  const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  const silencioso = req.context.get(SILENCIOSO);
  if (!silencioso) loading.iniciar();

  return next(request).pipe(
    catchError((err: HttpErrorResponse) => {
      const ehLogin = req.url.includes('/auth/login');
      if (err.status === 401 && !ehLogin) {
        auth.logout(false);
        toast.warning('Sua sessao expirou. Faca login novamente.');
        router.navigate(['/auth/login'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => err);
    }),
    finalize(() => { if (!silencioso) loading.terminar(); })
  );
};
