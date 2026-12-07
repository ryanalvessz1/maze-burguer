import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Ingrediente, MOTIVOS_PERDA, MotivoMovimentacao, Movimentacao, Page, Saldo, TipoMovimentacao } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { AdminService } from '../admin.service';

type Aba = 'saldo' | 'alertas' | 'movimentacoes';

/** Estoque: saldo em tempo real, alertas e movimentacoes (RF-028 a RF-033). */
@Component({
  standalone: false,
  selector: 'app-estoque',
  templateUrl: './estoque.component.html',
})
export class EstoqueComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);

  aba: Aba = 'saldo';
  saldos: Page<Saldo> | null = null;
  alertas: Page<Saldo> | null = null;
  movs: Page<Movimentacao> | null = null;
  ingredientes: Ingrediente[] = [];
  busca = '';
  filtroMov = { ingredienteId: null as number | null, tipo: null as TipoMovimentacao | null, motivo: null as MotivoMovimentacao | null, page: 0 };
  motivosPerda = MOTIVOS_PERDA;
  todosMotivos: MotivoMovimentacao[] = ['COMPRA', 'VENDA', 'AJUSTE', 'ESTORNO', 'DESPERDICIO', 'VENCIMENTO', 'QUEBRA', 'USO_INTERNO'];
  modalAberto = false;

  form = this.fb.group({
    ingredienteId: [null as number | null, Validators.required],
    tipo: ['SAIDA' as TipoMovimentacao, Validators.required],
    motivo: ['DESPERDICIO' as MotivoMovimentacao, Validators.required],
    quantidade: [null as number | null, [Validators.required, Validators.min(0.001)]],
    lote: [''],
    validade: [''],
    custoUnitario: [null as number | null],
    observacao: [''],
  });

  ngOnInit(): void {
    const aba = this.route.snapshot.queryParamMap.get('aba') as Aba | null;
    if (aba) this.aba = aba;
    this.admin.ingredientesAtivos().subscribe(p => this.ingredientes = p.content);
    this.carregarSaldo(0);
    this.carregarAlertas();
    this.carregarMovs();
    // ENTRADA manual = AJUSTE; SAIDA manual = perda com motivo
    this.form.controls.tipo.valueChanges.subscribe(t => this.form.patchValue({ motivo: t === 'ENTRADA' ? 'AJUSTE' : 'DESPERDICIO' }));
  }

  carregarSaldo(page: number): void {
    this.admin.saldo(this.busca, page).subscribe({ next: p => this.saldos = p, error: e => this.toast.error(mensagemErro(e)) });
  }
  carregarAlertas(page = 0): void {
    this.admin.alertas(page).subscribe(p => this.alertas = p);
  }
  carregarMovs(): void {
    this.admin.movimentacoes(this.filtroMov).subscribe(p => this.movs = p);
  }
  filtrarMovs(): void { this.filtroMov.page = 0; this.carregarMovs(); }
  paginaMovs(page: number): void { this.filtroMov.page = page; this.carregarMovs(); }

  verMovimentacoes(ingredienteId: number): void {
    this.filtroMov = { ingredienteId, tipo: null, motivo: null, page: 0 };
    this.aba = 'movimentacoes';
    this.carregarMovs();
  }

  abrir(ingredienteId?: number, tipo: TipoMovimentacao = 'SAIDA'): void {
    this.form.reset({ ingredienteId: ingredienteId ?? null, tipo, motivo: tipo === 'ENTRADA' ? 'AJUSTE' : 'DESPERDICIO',
                      quantidade: null, lote: '', validade: '', custoUnitario: null, observacao: '' });
    this.modalAberto = true;
  }

  unidadeSelecionada(): string {
    return this.ingredientes.find(i => i.id === this.form.value.ingredienteId)?.unidadePadrao ?? '';
  }

  registrar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    this.admin.registrarMovimentacao({ ...v, lote: v.lote || null, validade: v.validade || null, observacao: v.observacao || null }).subscribe({
      next: m => {
        this.toast.success(`${m.tipo === 'ENTRADA' ? 'Entrada' : 'Saída'} registrada: ${m.quantidade} ${m.unidade} de ${m.ingredienteNome}`);
        this.modalAberto = false;
        this.carregarSaldo(this.saldos?.page.number ?? 0);
        this.carregarAlertas();
        this.carregarMovs();
      },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }
}
