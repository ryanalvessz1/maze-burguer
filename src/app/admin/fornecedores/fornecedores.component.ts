import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Fornecedor, Page, StatusRegistro } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { AdminService } from '../admin.service';
import { formatarCnpj } from '../util';

/** CRUD de fornecedores (RF-021). O CNPJ e validado pelo algoritmo no back-end (RN07). */
@Component({
  standalone: false,
  selector: 'app-fornecedores',
  templateUrl: './fornecedores.component.html',
})
export class FornecedoresComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  pagina: Page<Fornecedor> | null = null;
  filtro = { busca: '', status: 'ATIVO' as StatusRegistro | null, page: 0 };
  editando: Fornecedor | null = null;
  modalAberto = false;
  erroCnpj = '';
  formatarCnpj = formatarCnpj;

  form = this.fb.group({
    razaoSocial: ['', [Validators.required, Validators.maxLength(160)]],
    cnpj: ['', [Validators.required, Validators.pattern(/^\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}$/)]],
    telefone: ['', Validators.maxLength(20)],
    email: ['', [Validators.email, Validators.maxLength(160)]],
    categorias: ['', Validators.maxLength(255)],
    status: ['ATIVO'],
  });

  ngOnInit(): void { this.carregar(); }

  carregar(): void {
    this.admin.fornecedores(this.filtro).subscribe({ next: p => this.pagina = p, error: e => this.toast.error(mensagemErro(e)) });
  }
  buscar(): void { this.filtro.page = 0; this.carregar(); }
  irPara(page: number): void { this.filtro.page = page; this.carregar(); }

  /** Mascara do CNPJ enquanto digita: 00.000.000/0000-00 */
  mascararCnpj(): void {
    const d = (this.form.value.cnpj ?? '').replace(/\D/g, '').slice(0, 14);
    let m = d;
    if (d.length > 2) m = d.slice(0, 2) + '.' + d.slice(2);
    if (d.length > 5) m = m.slice(0, 6) + '.' + m.slice(6);
    if (d.length > 8) m = m.slice(0, 10) + '/' + m.slice(10);
    if (d.length > 12) m = m.slice(0, 15) + '-' + m.slice(15);
    this.form.controls.cnpj.setValue(m, { emitEvent: false });
    this.erroCnpj = '';
  }

  abrir(f?: Fornecedor): void {
    this.editando = f ?? null;
    this.erroCnpj = '';
    this.form.reset({ razaoSocial: f?.razaoSocial ?? '', cnpj: f ? formatarCnpj(f.cnpj) : '', telefone: f?.telefone ?? '',
                      email: f?.email ?? '', categorias: f?.categorias ?? '', status: f?.status ?? 'ATIVO' });
    this.modalAberto = true;
  }

  salvar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    this.admin.salvarFornecedor({ ...v, email: v.email || undefined, id: this.editando?.id } as Partial<Fornecedor>).subscribe({
      next: () => { this.toast.success('Fornecedor salvo'); this.modalAberto = false; this.carregar(); },
      error: e => {
        this.erroCnpj = e?.error?.campos?.cnpj ?? (e.status === 409 ? e.error?.mensagem : '');
        this.toast.error(mensagemErro(e));
      },
    });
  }

  desativar(f: Fornecedor): void {
    if (!confirm(`Desativar "${f.razaoSocial}"?`)) return;
    this.admin.desativarFornecedor(f.id).subscribe({
      next: () => { this.toast.success('Fornecedor desativado'); this.carregar(); },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }
}
