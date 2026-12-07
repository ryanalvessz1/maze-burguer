import { Component, OnInit, inject } from '@angular/core';
import { Compra, Page, StatusCompra } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { AdminService } from '../admin.service';

/** Pedidos de compra ao fornecedor (RF-024). */
@Component({
  standalone: false,
  selector: 'app-compras',
  templateUrl: './compras.component.html',
})
export class ComprasComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  pagina: Page<Compra> | null = null;
  filtro = { status: null as StatusCompra | null, page: 0 };
  statusLista: StatusCompra[] = ['RASCUNHO', 'ENVIADO', 'RECEBIDO', 'CANCELADO'];

  ngOnInit(): void { this.carregar(); }

  carregar(): void {
    this.admin.compras(this.filtro).subscribe({ next: p => this.pagina = p, error: e => this.toast.error(mensagemErro(e)) });
  }
  buscar(): void { this.filtro.page = 0; this.carregar(); }
  irPara(page: number): void { this.filtro.page = page; this.carregar(); }
}
