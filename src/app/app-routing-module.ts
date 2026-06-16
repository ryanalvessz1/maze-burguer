import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./landing/landing.module').then(m => m.LandingModule),
    pathMatch: 'full'
  },
  {
    path: 'auth',
    loadChildren: () => import('./auth/auth.module').then(m => m.AuthModule)
  },
  {
    path: 'home',
    loadChildren: () => import('./customer/customer.module').then(m => m.CustomerModule),
    canActivate: [authGuard]
  },
  // Painel operacional — /painel/pedidos (admin ou operador)
  {
    path: 'painel',
    loadChildren: () => import('./painel/painel.module').then(m => m.PainelModule)
  },
  // Sistema de entregadores/motoboys
  {
    path: 'entregador',
    loadChildren: () => import('./delivery/delivery.module').then(m => m.DeliveryModule)
  },
  // Fluxo de pedido — rotas raiz: /cardapio, /produto/:id, /carrinho, /acompanhar/:id, etc.
  {
    path: '',
    loadChildren: () => import('./pedido/pedido.module').then(m => m.PedidoModule)
  },
  {
    path: 'admin',
    loadChildren: () => import('./admin/admin.module').then(m => m.AdminModule)
  },
  { path: '**', redirectTo: '/' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top' })],
  exports: [RouterModule]
})
export class AppRoutingModule {}
