import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaginacaoComponent } from './components/paginacao/paginacao.component';
import { StatusPedidoPipe } from './pipes/status-pedido.pipe';

@NgModule({
  declarations: [PaginacaoComponent, StatusPedidoPipe],
  imports: [CommonModule],
  exports: [PaginacaoComponent, StatusPedidoPipe],
})
export class SharedModule {}
