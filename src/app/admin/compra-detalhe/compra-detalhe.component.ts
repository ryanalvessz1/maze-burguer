import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Compra } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { AdminService } from '../admin.service';

/**
 * Detalhe do pedido de compra: RASCUNHO -> ENVIADO -> RECEBIDO.
 * Ao receber, o back-end gera ENTRADA no estoque e atualiza o custo do ingrediente (RN05).
 */
@Component({
  standalone: false,
  selector: 'app-compra-detalhe',
  templateUrl: './compra-detalhe.component.html',
})
export class CompraDetalheComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  compra: Compra | null = null;
  recebendo = false;
  receber = { lote: '', validade: '' };

  ngOnInit(): void { this.carregar(); }

  carregar(): void {
    this.admin.compra(Number(this.route.snapshot.paramMap.get('id'))).subscribe({
      next: c => this.compra = c, error: e => this.toast.error(mensagemErro(e)),
    });
  }

  enviar(): void {
    this.admin.enviarCompra(this.compra!.id).subscribe({
      next: c => { this.compra = c; this.toast.success('Pedido marcado como enviado ao fornecedor'); },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }

  confirmarRecebimento(): void {
    const dados = { lote: this.receber.lote || undefined, validade: this.receber.validade || undefined };
    this.admin.receberCompra(this.compra!.id, dados).subscribe({
      next: c => { this.compra = c; this.recebendo = false; this.toast.success('Mercadoria recebida: estoque e custos atualizados'); },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }

  cancelar(): void {
    if (!confirm('Cancelar este pedido de compra?')) return;
    this.admin.cancelarCompra(this.compra!.id).subscribe({
      next: () => { this.toast.success('Pedido de compra cancelado'); this.carregar(); },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }
}
