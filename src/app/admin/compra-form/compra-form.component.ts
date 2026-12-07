import { Component, OnInit, inject } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Fornecedor, FornecedorProduto, Ingrediente } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { AdminService } from '../admin.service';

/**
 * Criacao/edicao de pedido de compra (somente em RASCUNHO).
 * O preco unitario e opcional: vazio = preco do catalogo do fornecedor (calculado no back-end).
 */
@Component({
  standalone: false,
  selector: 'app-compra-form',
  templateUrl: './compra-form.component.html',
})
export class CompraFormComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  id: number | null = null;
  fornecedores: Fornecedor[] = [];
  ingredientes: Ingrediente[] = [];
  catalogo: FornecedorProduto[] = [];
  salvando = false;

  form = this.fb.group({
    fornecedorId: [null as number | null, Validators.required],
    observacoes: ['', Validators.maxLength(500)],
    itens: this.fb.array<FormGroup>([]),
  });

  get itens(): FormArray<FormGroup> { return this.form.controls.itens; }

  ngOnInit(): void {
    this.admin.fornecedores({ status: 'ATIVO', size: 100 }).subscribe(p => this.fornecedores = p.content);
    this.admin.ingredientesAtivos().subscribe(p => this.ingredientes = p.content);

    const param = this.route.snapshot.paramMap.get('id');
    this.id = param ? Number(param) : null;
    if (this.id) {
      this.admin.compra(this.id).subscribe(c => {
        if (c.status !== 'RASCUNHO') { this.router.navigate(['/admin/compras', c.id]); return; }
        this.form.patchValue({ fornecedorId: c.fornecedorId, observacoes: c.observacoes ?? '' });
        c.itens.forEach(i => this.itens.push(this.novoItem(i.ingredienteId, i.quantidade, i.precoUnitario)));
        this.carregarCatalogo();
      });
    } else {
      // atalhos vindos da cotacao/fornecedor: ?fornecedor=1&ingrediente=2
      const q = this.route.snapshot.queryParamMap;
      const forn = q.get('fornecedor');
      const ing = q.get('ingrediente');
      if (forn) { this.form.patchValue({ fornecedorId: Number(forn) }); this.carregarCatalogo(); }
      this.itens.push(this.novoItem(ing ? Number(ing) : null));
    }
  }

  novoItem(ingredienteId: number | null = null, quantidade: number | null = null, preco: number | null = null): FormGroup {
    return this.fb.group({
      ingredienteId: [ingredienteId, Validators.required],
      quantidade: [quantidade, [Validators.required, Validators.min(0.001)]],
      precoUnitario: [preco, Validators.min(0.0001)],
    });
  }

  adicionar(): void { this.itens.push(this.novoItem()); }
  remover(i: number): void { this.itens.removeAt(i); }

  carregarCatalogo(): void {
    const id = this.form.value.fornecedorId;
    this.catalogo = [];
    if (id) this.admin.catalogo(id).subscribe(p => this.catalogo = p.content);
  }

  ingrediente(i: number): Ingrediente | undefined {
    return this.ingredientes.find(x => x.id === this.itens.at(i).value.ingredienteId);
  }

  /** Preco do catalogo convertido para a unidade padrao do ingrediente (para mostrar como sugestao). */
  precoCatalogo(i: number): number | null {
    const ing = this.ingrediente(i);
    const p = this.catalogo.find(c => c.ingredienteId === ing?.id);
    if (!ing || !p) return null;
    const fator: Record<string, number> = { G: 1, KG: 1000, ML: 1, L: 1000, UN: 1 };
    return p.preco * fator[ing.unidadePadrao] / fator[p.unidadeVenda];
  }

  subtotal(i: number): number | null {
    const v = this.itens.at(i).value;
    const preco = v.precoUnitario || this.precoCatalogo(i);
    return preco && v.quantidade ? preco * v.quantidade : null;
  }

  get total(): number {
    return this.itens.controls.reduce((s, _, i) => s + (this.subtotal(i) ?? 0), 0);
  }

  salvar(): void {
    if (this.form.invalid || !this.itens.length) {
      this.form.markAllAsTouched();
      this.toast.warning(this.itens.length ? 'Confira os campos destacados' : 'Adicione pelo menos 1 item');
      return;
    }
    const v = this.form.getRawValue();
    const dados = {
      fornecedorId: v.fornecedorId!, observacoes: v.observacoes || undefined,
      itens: v.itens.map(i => ({ ingredienteId: i['ingredienteId'], quantidade: Number(i['quantidade']),
                                 precoUnitario: i['precoUnitario'] ? Number(i['precoUnitario']) : null })),
    };
    this.salvando = true;
    this.admin.salvarCompra(this.id, dados).subscribe({
      next: c => { this.toast.success('Pedido de compra salvo como rascunho'); this.router.navigate(['/admin/compras', c.id]); },
      error: e => { this.salvando = false; this.toast.error(mensagemErro(e)); },
    });
  }
}
