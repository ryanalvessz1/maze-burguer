import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Fornecedor, FornecedorProduto, Ingrediente, UNIDADES, Unidade } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { AdminService } from '../admin.service';
import { formatarCnpj } from '../util';

/** Catalogo do fornecedor: quais ingredientes ele vende e a que preco (RF-022). */
@Component({
  standalone: false,
  selector: 'app-fornecedor-detalhe',
  templateUrl: './fornecedor-detalhe.component.html',
})
export class FornecedorDetalheComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);

  id = 0;
  fornecedor: Fornecedor | null = null;
  produtos: FornecedorProduto[] = [];
  ingredientes: Ingrediente[] = [];
  unidades = UNIDADES;
  formatarCnpj = formatarCnpj;

  form = this.fb.group({
    ingredienteId: [null as number | null, Validators.required],
    preco: [null as number | null, [Validators.required, Validators.min(0.0001)]],
    unidadeVenda: ['G' as Unidade, Validators.required],
  });

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.admin.fornecedor(this.id).subscribe(f => this.fornecedor = f);
    this.admin.ingredientesAtivos().subscribe(p => this.ingredientes = p.content);
    this.carregar();
  }

  carregar(): void {
    this.admin.catalogo(this.id).subscribe({ next: p => this.produtos = p.content, error: e => this.toast.error(mensagemErro(e)) });
  }

  aoEscolher(): void {
    const ing = this.ingredientes.find(i => i.id === this.form.value.ingredienteId);
    if (ing) this.form.patchValue({ unidadeVenda: ing.unidadePadrao });
  }

  editar(p: FornecedorProduto): void {
    this.form.setValue({ ingredienteId: p.ingredienteId, preco: p.preco, unidadeVenda: p.unidadeVenda });
  }

  salvar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    this.admin.salvarProduto(this.id, { ingredienteId: v.ingredienteId!, preco: v.preco!, unidadeVenda: v.unidadeVenda! }).subscribe({
      next: () => {
        this.toast.success('Catálogo atualizado (preço registrado no histórico)');
        this.form.reset({ ingredienteId: null, preco: null, unidadeVenda: 'G' });
        this.carregar();
      },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }

  remover(p: FornecedorProduto): void {
    if (!confirm(`Remover ${p.ingredienteNome} do catálogo?`)) return;
    this.admin.removerProduto(this.id, p.id).subscribe({ next: () => this.carregar(), error: e => this.toast.error(mensagemErro(e)) });
  }
}
