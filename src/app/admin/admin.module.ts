import { NgModule, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { SharedModule } from '../shared/shared.module';
import { roleGuard } from '../core/guards/role.guard';
import { AuthService } from '../core/services/auth.service';
import { AdminLayoutComponent } from './layout/admin-layout.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { CozinhaComponent } from './cozinha/cozinha.component';
import { PedidosComponent } from './pedidos/pedidos.component';
import { PedidoDetalheComponent } from './pedido-detalhe/pedido-detalhe.component';
import { CategoriasComponent } from './categorias/categorias.component';
import { PratosComponent } from './pratos/pratos.component';
import { PratoFormComponent } from './prato-form/prato-form.component';
import { IngredientesComponent } from './ingredientes/ingredientes.component';
import { EstoqueComponent } from './estoque/estoque.component';
import { FornecedoresComponent } from './fornecedores/fornecedores.component';
import { FornecedorDetalheComponent } from './fornecedor-detalhe/fornecedor-detalhe.component';
import { CotacaoComponent } from './cotacao/cotacao.component';
import { ComprasComponent } from './compras/compras.component';
import { CompraFormComponent } from './compra-form/compra-form.component';
import { CompraDetalheComponent } from './compra-detalhe/compra-detalhe.component';
import { UsuariosComponent } from './usuarios/usuarios.component';

// RF-043: cada rota declara quais perfis podem entrar (conferido pelo roleGuard)
const gestao = { canActivate: [roleGuard], data: { perfis: ['ADMIN', 'GERENTE'] } };
const equipe = { canActivate: [roleGuard], data: { perfis: ['ADMIN', 'GERENTE', 'COZINHEIRO'] } };
const admin = { canActivate: [roleGuard], data: { perfis: ['ADMIN'] } };

const routes: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    children: [
      // /admin -> cozinheiro vai para a cozinha, gestores para o dashboard
      { path: '', pathMatch: 'full', redirectTo: () => inject(AuthService).perfil() === 'COZINHEIRO' ? 'cozinha' : 'dashboard' },
      { path: 'dashboard', component: DashboardComponent, ...gestao },
      { path: 'cozinha', component: CozinhaComponent, ...equipe },
      { path: 'pedidos', component: PedidosComponent, ...equipe },
      { path: 'pedidos/:id', component: PedidoDetalheComponent, ...equipe },
      { path: 'categorias', component: CategoriasComponent, ...gestao },
      { path: 'pratos', component: PratosComponent, ...gestao },
      { path: 'pratos/novo', component: PratoFormComponent, ...gestao },
      { path: 'pratos/:id', component: PratoFormComponent, ...gestao },
      { path: 'ingredientes', component: IngredientesComponent, ...gestao },
      { path: 'estoque', component: EstoqueComponent, ...gestao },
      { path: 'fornecedores', component: FornecedoresComponent, ...gestao },
      { path: 'fornecedores/:id', component: FornecedorDetalheComponent, ...gestao },
      { path: 'cotacao', component: CotacaoComponent, ...gestao },
      { path: 'compras', component: ComprasComponent, ...gestao },
      { path: 'compras/nova', component: CompraFormComponent, ...gestao },
      { path: 'compras/:id', component: CompraDetalheComponent, ...gestao },
      { path: 'compras/:id/editar', component: CompraFormComponent, ...gestao },
      { path: 'usuarios', component: UsuariosComponent, ...admin },
    ],
  },
];

@NgModule({
  declarations: [
    AdminLayoutComponent, DashboardComponent, CozinhaComponent, PedidosComponent, PedidoDetalheComponent,
    CategoriasComponent, PratosComponent, PratoFormComponent, IngredientesComponent, EstoqueComponent,
    FornecedoresComponent, FornecedorDetalheComponent, CotacaoComponent, ComprasComponent, CompraFormComponent,
    CompraDetalheComponent, UsuariosComponent,
  ],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, SharedModule, BaseChartDirective, RouterModule.forChild(routes)],
})
export class AdminModule {}
