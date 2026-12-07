import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../shared/shared.module';
import { roleGuard } from '../core/guards/role.guard';
import { LojaLayoutComponent } from './layout/loja-layout.component';
import { CardapioComponent } from './cardapio/cardapio.component';
import { PratoDetalheComponent } from './prato-detalhe/prato-detalhe.component';
import { CarrinhoComponent } from './carrinho/carrinho.component';
import { CheckoutComponent } from './checkout/checkout.component';
import { MeusPedidosComponent } from './meus-pedidos/meus-pedidos.component';
import { AcompanharComponent } from './acompanhar/acompanhar.component';
import { PerfilComponent } from './perfil/perfil.component';

const somenteCliente = { canActivate: [roleGuard], data: { perfis: ['CLIENTE'] } };

const routes: Routes = [
  {
    path: '',
    component: LojaLayoutComponent,
    children: [
      // publicas (RF-001 a RF-003): nao precisa estar logado
      { path: 'cardapio', component: CardapioComponent },
      { path: 'cardapio/:id', component: PratoDetalheComponent },
      { path: 'carrinho', component: CarrinhoComponent },
      // so cliente logado (RF-005 a RF-008)
      { path: 'checkout', component: CheckoutComponent, ...somenteCliente },
      { path: 'meus-pedidos', component: MeusPedidosComponent, ...somenteCliente },
      { path: 'meus-pedidos/:id', component: AcompanharComponent, ...somenteCliente },
      { path: 'perfil', component: PerfilComponent, ...somenteCliente },
    ],
  },
];

@NgModule({
  declarations: [
    LojaLayoutComponent, CardapioComponent, PratoDetalheComponent, CarrinhoComponent,
    CheckoutComponent, MeusPedidosComponent, AcompanharComponent, PerfilComponent,
  ],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, SharedModule, RouterModule.forChild(routes)],
})
export class LojaModule {}
