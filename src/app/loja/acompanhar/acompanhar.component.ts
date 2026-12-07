import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subscription, interval, startWith, switchMap } from 'rxjs';
import { ETAPAS_PEDIDO, HistoricoStatus, Pedido, StatusPedido } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { LojaService } from '../loja.service';

/** Acompanhamento do pedido com linha do tempo (RF-007). Atualiza sozinho a cada 15s. */
@Component({
  standalone: false,
  selector: 'app-acompanhar',
  templateUrl: './acompanhar.component.html',
  styleUrls: ['../loja.scss', './acompanhar.component.scss'],
})
export class AcompanharComponent implements OnInit, OnDestroy {
  pedido: Pedido | null = null;
  novo = false;
  erro = '';
  etapas = ETAPAS_PEDIDO;
  cancelando = false;
  motivo = '';
  private sub?: Subscription;

  constructor(private route: ActivatedRoute, private loja: LojaService, private toast: ToastService) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.novo = this.route.snapshot.queryParamMap.has('novo');
    let primeira = true;
    this.sub = interval(15000).pipe(
      startWith(0),
      // primeira carga mostra loading; as atualizacoes automaticas sao silenciosas
      switchMap(() => { const s = !primeira; primeira = false; return this.loja.pedido(id, s); })
    ).subscribe({
      next: p => {
        if (this.pedido && this.pedido.status !== p.status) {
          this.toast.info(`Seu pedido agora está: ${p.status.replace('_', ' ').toLowerCase()}`);
        }
        this.pedido = p;
        if (['FINALIZADO', 'CANCELADO'].includes(p.status)) this.sub?.unsubscribe();
      },
      error: e => this.erro = mensagemErro(e, 'Pedido nao encontrado'),
    });
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  indiceAtual(): number {
    if (!this.pedido) return -1;
    if (this.pedido.status === 'FINALIZADO') return this.etapas.length;
    return this.etapas.indexOf(this.pedido.status);
  }

  /** Horario em que o pedido entrou em cada etapa (vem do historico). */
  horario(status: StatusPedido): HistoricoStatus | undefined {
    return this.pedido?.historico.find(h => h.status === status);
  }

  podeCancelar(): boolean {
    return !!this.pedido && ['RECEBIDO', 'CONFIRMADO'].includes(this.pedido.status);
  }

  cancelar(): void {
    if (!this.pedido || this.motivo.trim().length < 3) {
      this.toast.warning('Informe o motivo do cancelamento');
      return;
    }
    this.loja.cancelar(this.pedido.id, this.motivo.trim()).subscribe({
      next: p => { this.pedido = p; this.cancelando = false; this.toast.success('Pedido cancelado'); },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }
}
