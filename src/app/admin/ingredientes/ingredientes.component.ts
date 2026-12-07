import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Ingrediente, Page, StatusRegistro, UNIDADES } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { AdminService } from '../admin.service';

/** CRUD de ingredientes (RF-027). */
@Component({
  standalone: false,
  selector: 'app-ingredientes',
  templateUrl: './ingredientes.component.html',
})
export class IngredientesComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  pagina: Page<Ingrediente> | null = null;
  filtro = { nome: '', status: 'ATIVO' as StatusRegistro | null, page: 0 };
  unidades = UNIDADES;
  editando: Ingrediente | null = null;
  modalAberto = false;

  form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(120)]],
    sku: ['', [Validators.required, Validators.maxLength(40)]],
    unidadePadrao: ['G', Validators.required],
    estoqueMinimo: [0, [Validators.required, Validators.min(0)]],
    custoUnitario: [0, [Validators.required, Validators.min(0)]],
    status: ['ATIVO'],
  });

  ngOnInit(): void { this.carregar(); }

  carregar(): void {
    this.admin.ingredientes(this.filtro).subscribe({ next: p => this.pagina = p, error: e => this.toast.error(mensagemErro(e)) });
  }
  buscar(): void { this.filtro.page = 0; this.carregar(); }
  irPara(page: number): void { this.filtro.page = page; this.carregar(); }

  abrir(i?: Ingrediente): void {
    this.editando = i ?? null;
    this.form.reset({
      nome: i?.nome ?? '', sku: i?.sku ?? '', unidadePadrao: i?.unidadePadrao ?? 'G',
      estoqueMinimo: i?.estoqueMinimo ?? 0, custoUnitario: i?.custoUnitario ?? 0, status: i?.status ?? 'ATIVO',
    });
    this.modalAberto = true;
  }

  salvar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.admin.salvarIngrediente({ ...this.form.getRawValue(), id: this.editando?.id } as Partial<Ingrediente>).subscribe({
      next: () => { this.toast.success('Ingrediente salvo'); this.modalAberto = false; this.carregar(); },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }

  desativar(i: Ingrediente): void {
    if (!confirm(`Desativar "${i.nome}"?`)) return;
    this.admin.desativarIngrediente(i.id).subscribe({
      next: () => { this.toast.success('Ingrediente desativado'); this.carregar(); },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }
}
