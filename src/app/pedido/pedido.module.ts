import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';

import { authGuard } from '../core/guards/auth.guard';

import { CardapioComponent }          from './pages/cardapio/cardapio.component';
import { ProdutoDetalheComponent }    from './pages/produto-detalhe/produto-detalhe.component';
import { CarrinhoPedidoComponent }    from './pages/carrinho-pedido/carrinho-pedido.component';
import { EnderecoComponent }          from './pages/endereco-pedido/endereco-pedido.component';
import { PagamentoPixComponent }      from './pages/pagamento-pix/pagamento-pix.component';
import { AcompanharPedidoComponent }  from './pages/acompanhar-pedido/acompanhar-pedido.component';
import { AvaliacaoPedidoComponent }   from './pages/avaliacao-pedido/avaliacao-pedido.component';

const routes: Routes = [
  { path: 'cardapio',            component: CardapioComponent                                  },
  { path: 'produto/:id',         component: ProdutoDetalheComponent                            },
  { path: 'carrinho',            component: CarrinhoPedidoComponent,  canActivate: [authGuard] },
  { path: 'endereco',            component: EnderecoComponent,        canActivate: [authGuard] },
  { path: 'pagamento',           component: PagamentoPixComponent,    canActivate: [authGuard] },
  { path: 'acompanhar/:id',      component: AcompanharPedidoComponent, canActivate: [authGuard] },
  { path: 'avaliacao/:id',       component: AvaliacaoPedidoComponent,  canActivate: [authGuard] },
];

@NgModule({
  declarations: [
    CardapioComponent,
    ProdutoDetalheComponent,
    CarrinhoPedidoComponent,
    EnderecoComponent,
    PagamentoPixComponent,
    AcompanharPedidoComponent,
    AvaliacaoPedidoComponent,
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    HttpClientModule,
    RouterModule.forChild(routes),
  ]
})
export class PedidoModule {}
