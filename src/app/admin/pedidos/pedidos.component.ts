import { Component, OnInit } from '@angular/core';
import { CanalPedido, Page, Pedido, STATUS_PEDIDO_LABEL, StatusPedido } from '../../core/models';
import { mensagemErro } from '../../core/services/api.service';
import { PedidoAcoesBase } from './pedido-acoes.base';

/** Lista de pedidos com filtros e paginacao (RF-019). */
@Component({
  standalone: false,
  selector: 'app-pedidos',
  templateUrl: './pedidos.component.html',
})
export class PedidosComponent extends PedidoAcoesBase implements OnInit {
  pagina: Page<Pedido> | null = null;
  statusLista = Object.keys(STATUS_PEDIDO_LABEL) as StatusPedido[];
  canais: CanalPedido[] = ['SITE', 'APP', 'TELEFONE'];
  filtro = { status: null as StatusPedido | null, canal: null as CanalPedido | null, dataInicio: '', dataFim: '', page: 0 };

  ngOnInit(): void { this.recarregar(); }

  buscar(): void { this.filtro.page = 0; this.recarregar(); }

  limpar(): void {
    this.filtro = { status: null, canal: null, dataInicio: '', dataFim: '', page: 0 };
    this.recarregar();
  }

  irPara(page: number): void { this.filtro.page = page; this.recarregar(); }

  recarregar(): void {
    this.admin.pedidos(this.filtro).subscribe({ next: p => this.pagina = p, error: e => this.toast.error(mensagemErro(e)) });
  }

  qtdItens(p: Pedido): number { return p.itens.reduce((s, i) => s + i.quantidade, 0); }
}
