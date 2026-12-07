import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { roleGuard } from './core/guards/role.guard';

const routes: Routes = [
  // Pagina inicial (vitrine da marca)
  { path: '', pathMatch: 'full', loadChildren: () => import('./landing/landing.module').then(m => m.LandingModule) },
  // Login e cadastro
  { path: 'auth', loadChildren: () => import('./auth/auth.module').then(m => m.AuthModule) },
  // Painel administrativo: ADMIN, GERENTE e COZINHEIRO (cliente nao entra - RF-043)
  {
    path: 'admin',
    canActivate: [roleGuard],
    data: { perfis: ['ADMIN', 'GERENTE', 'COZINHEIRO'] },
    loadChildren: () => import('./admin/admin.module').then(m => m.AdminModule),
  },
  // Loja do cliente: /cardapio, /carrinho, /checkout, /meus-pedidos...
  { path: '', loadChildren: () => import('./loja/loja.module').then(m => m.LojaModule) },
  { path: '**', redirectTo: '' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top' })],
  exports: [RouterModule],
})
export class AppRoutingModule {}
