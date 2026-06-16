import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';

import { roleGuard } from '../core/guards/role.guard';
import { PainelPedidosComponent } from './pages/painel-pedidos/painel-pedidos.component';

const routes: Routes = [
  {
    path: 'pedidos',
    component: PainelPedidosComponent,
    canActivate: [roleGuard]
  },
  { path: '', redirectTo: 'pedidos', pathMatch: 'full' }
];

@NgModule({
  declarations: [PainelPedidosComponent],
  imports: [
    CommonModule,
    RouterModule.forChild(routes)
  ]
})
export class PainelModule {}
