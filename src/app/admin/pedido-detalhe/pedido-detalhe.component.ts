import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Pedido } from '../../core/models';
import { mensagemErro } from '../../core/services/api.service';
import { PedidoAcoesBase } from '../pedidos/pedido-acoes.base';

/** Detalhe do pedido: itens, observacoes, cliente, valores e linha do tempo (RF-020). */
@Component({
  standalone: false,
  selector: 'app-pedido-detalhe',
  templateUrl: './pedido-detalhe.component.html',
})
export class PedidoDetalheComponent extends PedidoAcoesBase implements OnInit {
  pedido: Pedido | null = null;
  erro = '';

  constructor(private route: ActivatedRoute) { super(); }

  ngOnInit(): void { this.recarregar(); }

  recarregar(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.admin.pedido(id).subscribe({ next: p => this.pedido = p, error: e => this.erro = mensagemErro(e) });
  }

  protected override aoAtualizar(p: Pedido): void { this.pedido = p; }
}
