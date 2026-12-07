import { Component, OnInit, inject } from '@angular/core';
import { Categoria, Page, Prato, StatusPrato } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { AdminService } from '../admin.service';

/** Lista de pratos com custo e food cost (RF-010 / RF-013). */
@Component({
  standalone: false,
  selector: 'app-pratos',
  templateUrl: './pratos.component.html',
})
export class PratosComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  pagina: Page<Prato> | null = null;
  categorias: Categoria[] = [];
  filtro = { nome: '', categoriaId: null as number | null, status: null as StatusPrato | null, page: 0 };

  ngOnInit(): void {
    this.admin.categorias(0, 100).subscribe(p => this.categorias = p.content);
    this.carregar();
  }

  carregar(): void {
    this.admin.pratos(this.filtro).subscribe({ next: p => this.pagina = p, error: e => this.toast.error(mensagemErro(e)) });
  }

  buscar(): void { this.filtro.page = 0; this.carregar(); }
  irPara(page: number): void { this.filtro.page = page; this.carregar(); }

  desativar(p: Prato): void {
    if (!confirm(`Inativar "${p.nome}"? Ele sai do cardápio.`)) return;
    this.admin.desativarPrato(p.id).subscribe({
      next: () => { this.toast.success('Prato inativado'); this.carregar(); },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }
}
