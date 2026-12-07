import { Component, OnInit } from '@angular/core';
import { Page, Pedido } from '../../core/models';
import { mensagemErro } from '../../core/services/api.service';
import { LojaService } from '../loja.service';

/** Historico de pedidos do cliente, mais recente primeiro (RF-008). */
@Component({
  standalone: false,
  selector: 'app-meus-pedidos',
  templateUrl: './meus-pedidos.component.html',
  styleUrls: ['../loja.scss', './meus-pedidos.component.scss'],
})
export class MeusPedidosComponent implements OnInit {
  pagina: Page<Pedido> | null = null;
  erro = '';

  constructor(private loja: LojaService) {}

  ngOnInit(): void { this.carregar(0); }

  carregar(page: number): void {
    this.loja.meusPedidos(page).subscribe({
      next: p => this.pagina = p,
      error: e => this.erro = mensagemErro(e),
    });
  }

  resumoItens(p: Pedido): string {
    return p.itens.map(i => `${i.quantidade}x ${i.pratoNome}`).join(', ');
  }
}
