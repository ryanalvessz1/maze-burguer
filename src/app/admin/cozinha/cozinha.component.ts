import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription, forkJoin, interval, startWith, switchMap } from 'rxjs';
import { Pedido, StatusPedido } from '../../core/models';
import { PedidoAcoesBase } from '../pedidos/pedido-acoes.base';

interface Coluna { status: StatusPedido; titulo: string; pedidos: Pedido[]; }

/** Tela da cozinha: pedidos em fila por etapa, atualizando a cada 20s. */
@Component({
  standalone: false,
  selector: 'app-cozinha',
  templateUrl: './cozinha.component.html',
  styleUrls: ['./cozinha.component.scss'],
})
export class CozinhaComponent extends PedidoAcoesBase implements OnInit, OnDestroy {
  colunas: Coluna[] = [
    { status: 'RECEBIDO', titulo: 'Recebidos', pedidos: [] },
    { status: 'CONFIRMADO', titulo: 'Confirmados', pedidos: [] },
    { status: 'EM_PREPARO', titulo: 'Em preparo', pedidos: [] },
    { status: 'PRONTO', titulo: 'Prontos', pedidos: [] },
  ];
  atualizadoEm: Date | null = null;
  private sub?: Subscription;
  private silencioso = false;

  ngOnInit(): void {
    this.sub = interval(20000).pipe(startWith(0)).subscribe(() => this.recarregar());
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  recarregar(): void {
    const s = this.silencioso;
    this.silencioso = true;
    forkJoin(this.colunas.map(c =>
      // pedidos mais antigos primeiro: fila de producao
      this.admin.fila(c.status, s)
    )).subscribe({
      next: paginas => {
        paginas.forEach((p, i) => this.colunas[i].pedidos = p.content);
        this.atualizadoEm = new Date();
      },
      error: () => {},
    });
  }

  minutosDesde(data: string): number {
    return Math.max(0, Math.floor((Date.now() - new Date(data).getTime()) / 60000));
  }
}
