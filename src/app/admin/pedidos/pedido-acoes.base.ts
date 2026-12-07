import { Directive, inject } from '@angular/core';
import { Pedido } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { PROXIMO_STATUS } from '../../core/models';
import { AdminService } from '../admin.service';
import { podeAvancar, podeCancelar, rotuloAvancar } from '../util';

/**
 * Acoes comuns das telas de pedido (cozinha, lista e detalhe):
 * avancar status e cancelar com motivo. Cada tela so implementa "recarregar()".
 */
@Directive()
export abstract class PedidoAcoesBase {
  protected admin = inject(AdminService);
  protected toast = inject(ToastService);
  auth = inject(AuthService);

  pedidoCancelando: Pedido | null = null;
  motivo = '';
  processando = false;

  rotuloAvancar = rotuloAvancar;
  podeAvancar = (p: Pedido) => podeAvancar(p, this.auth.perfil());
  podeCancelar = (p: Pedido) => podeCancelar(p, this.auth.perfil());

  abstract recarregar(): void;

  avancar(p: Pedido, evento?: Event): void {
    evento?.stopPropagation();
    const proximo = PROXIMO_STATUS[p.status];
    if (!proximo) return;
    this.processando = true;
    this.admin.mudarStatus(p.id, proximo).subscribe({
      next: atualizado => {
        this.processando = false;
        this.toast.success(`Pedido #${p.id}: ${rotuloAvancar(p.status).toLowerCase()} ✓`
          + (proximo === 'CONFIRMADO' ? ' (estoque baixado)' : ''));
        this.aoAtualizar(atualizado);
      },
      error: e => { this.processando = false; this.toast.error(mensagemErro(e)); },
    });
  }

  abrirCancelamento(p: Pedido, evento?: Event): void {
    evento?.stopPropagation();
    this.pedidoCancelando = p;
    this.motivo = '';
  }

  confirmarCancelamento(): void {
    const p = this.pedidoCancelando;
    if (!p) return;
    if (this.motivo.trim().length < 3) { this.toast.warning('Informe o motivo do cancelamento'); return; }
    this.processando = true;
    this.admin.cancelarPedido(p.id, this.motivo.trim()).subscribe({
      next: atualizado => {
        this.processando = false;
        this.pedidoCancelando = null;
        this.toast.success(`Pedido #${p.id} cancelado` + (p.status !== 'RECEBIDO' ? ' e estoque estornado' : ''));
        this.aoAtualizar(atualizado);
      },
      error: e => { this.processando = false; this.toast.error(mensagemErro(e)); },
    });
  }

  /** Por padrao recarrega a lista; o detalhe sobrescreve para so trocar o pedido. */
  protected aoAtualizar(_p: Pedido): void { this.recarregar(); }
}
