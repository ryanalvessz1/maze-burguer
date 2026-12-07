import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Categoria, Page } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { AdminService } from '../admin.service';

/** CRUD de categorias (RF-009). Excluir = desativar (RN06). */
@Component({
  standalone: false,
  selector: 'app-categorias',
  templateUrl: './categorias.component.html',
})
export class CategoriasComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  pagina: Page<Categoria> | null = null;
  page = 0;
  editando: Categoria | null = null;
  modalAberto = false;

  form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(80)]],
    descricao: ['', Validators.maxLength(255)],
    ordem: [0, [Validators.required, Validators.min(0)]],
    status: ['ATIVO'],
  });

  ngOnInit(): void { this.carregar(); }

  carregar(): void {
    this.admin.categorias(this.page).subscribe({ next: p => this.pagina = p, error: e => this.toast.error(mensagemErro(e)) });
  }

  irPara(page: number): void { this.page = page; this.carregar(); }

  abrir(c?: Categoria): void {
    this.editando = c ?? null;
    this.form.reset({ nome: c?.nome ?? '', descricao: c?.descricao ?? '', ordem: c?.ordem ?? (this.pagina?.page.totalElements ?? 0) + 1, status: c?.status ?? 'ATIVO' });
    this.modalAberto = true;
  }

  salvar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const dados = { ...this.form.getRawValue(), id: this.editando?.id } as Partial<Categoria>;
    this.admin.salvarCategoria(dados).subscribe({
      next: () => { this.toast.success('Categoria salva'); this.modalAberto = false; this.carregar(); },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }

  desativar(c: Categoria): void {
    if (!confirm(`Desativar a categoria "${c.nome}"? Ela some do cardápio.`)) return;
    this.admin.desativarCategoria(c.id).subscribe({
      next: () => { this.toast.success('Categoria desativada'); this.carregar(); },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }
}
