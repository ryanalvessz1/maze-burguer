import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subscription, concatMap, debounceTime, of, switchMap, catchError, tap } from 'rxjs';
import { Categoria, FichaItem, FichaTecnica, Ingrediente, Prato, UNIDADES, Unidade } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { AdminService } from '../admin.service';

/**
 * Cadastro do prato + ficha tecnica (RF-010, RF-011, RF-012, RF-013, RF-014).
 * A ficha e um FormArray: cada linha e um ingrediente com quantidade, unidade e fator de correcao.
 * O custo e calculado pelo back-end (FichaTecnicaService) a cada alteracao.
 */
@Component({
  standalone: false,
  selector: 'app-prato-form',
  templateUrl: './prato-form.component.html',
  styleUrls: ['./prato-form.component.scss'],
})
export class PratoFormComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  id: number | null = null;
  fichaExiste = false;
  categorias: Categoria[] = [];
  ingredientes: Ingrediente[] = [];
  unidades = UNIDADES;
  calculo: FichaTecnica | null = null;
  erroCalculo = '';
  salvando = false;
  private sub?: Subscription;

  form = this.fb.group({
    prato: this.fb.group({
      nome: ['', [Validators.required, Validators.maxLength(120)]],
      categoriaId: [null as number | null, Validators.required],
      descricao: [''],
      fotoUrl: ['', Validators.maxLength(500)],
      precoVenda: [null as number | null, [Validators.required, Validators.min(0.01)]],
      tempoPreparoMin: [15, [Validators.required, Validators.min(1)]],
      status: ['INATIVO'],
    }),
    ficha: this.fb.group({
      rendimento: [1, [Validators.required, Validators.min(1)]],
      modoPreparo: [''],
      itens: this.fb.array<FormGroup>([]),
    }),
  });

  get pratoForm(): FormGroup { return this.form.controls.prato; }
  get fichaForm(): FormGroup { return this.form.controls.ficha; }
  get itens(): FormArray<FormGroup> { return this.form.controls.ficha.controls.itens; }

  ngOnInit(): void {
    const param = this.route.snapshot.paramMap.get('id');
    this.id = param && param !== 'novo' ? Number(param) : null;

    this.admin.categorias(0, 100).subscribe(p => this.categorias = p.content.filter(c => c.status === 'ATIVO'));
    this.admin.ingredientesAtivos().subscribe(p => this.ingredientes = p.content);

    if (this.id) {
      this.admin.prato(this.id).subscribe(p => this.preencherPrato(p));
      this.admin.ficha(this.id).subscribe({
        next: f => { this.fichaExiste = true; this.preencherFicha(f); },
        error: () => this.adicionarItem(), // prato ainda sem ficha
      });
    } else {
      this.adicionarItem();
    }

    // Custo em tempo real: espera 400ms sem digitar e pede o calculo ao back-end
    this.sub = this.form.valueChanges.pipe(
      debounceTime(400),
      switchMap(() => this.simular()),
    ).subscribe();
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  // ------------------------------------------------------------ FormArray da ficha

  novoItem(item?: Partial<FichaItem>): FormGroup {
    return this.fb.group({
      ingredienteId: [item?.ingredienteId ?? null, Validators.required],
      quantidade: [item?.quantidade ?? null, [Validators.required, Validators.min(0.001)]],
      unidade: [item?.unidade ?? 'G' as Unidade, Validators.required],
      // RN08: fator de correcao >= 1.0
      fatorCorrecao: [item?.fatorCorrecao ?? 1, [Validators.required, Validators.min(1)]],
    });
  }

  adicionarItem(): void { this.itens.push(this.novoItem()); }

  removerItem(i: number): void { this.itens.removeAt(i); }

  /** Ao escolher o ingrediente, sugere a unidade padrao dele. */
  aoEscolherIngrediente(i: number): void {
    const linha = this.itens.at(i);
    const ing = this.ingredientes.find(x => x.id === Number(linha.value.ingredienteId));
    if (ing) linha.patchValue({ unidade: ing.unidadePadrao === 'KG' ? 'G' : ing.unidadePadrao === 'L' ? 'ML' : ing.unidadePadrao });
  }

  unidadesCompativeis(i: number): Unidade[] {
    const ing = this.ingredientes.find(x => x.id === Number(this.itens.at(i).value.ingredienteId));
    if (!ing) return this.unidades;
    if (['G', 'KG'].includes(ing.unidadePadrao)) return ['G', 'KG'];
    if (['ML', 'L'].includes(ing.unidadePadrao)) return ['ML', 'L'];
    return ['UN'];
  }

  custoDaLinha(i: number): number | null {
    const id = Number(this.itens.at(i).value.ingredienteId);
    return this.calculo?.itens.find(x => x.ingredienteId === id)?.custo ?? null;
  }

  // ------------------------------------------------------------ calculo e gravacao

  private itensValidos(): FichaItem[] {
    return this.itens.controls.filter(c => c.valid).map(c => ({
      ingredienteId: Number(c.value.ingredienteId), quantidade: Number(c.value.quantidade),
      unidade: c.value.unidade, fatorCorrecao: Number(c.value.fatorCorrecao),
    }));
  }

  private simular(): Observable<unknown> {
    const preco = Number(this.pratoForm.value.precoVenda);
    const itens = this.itensValidos();
    const rendimento = Number(this.fichaForm.value.rendimento);
    if (!preco || preco <= 0 || itens.length === 0 || !rendimento || rendimento < 1) {
      this.calculo = null;
      return of(null);
    }
    return this.admin.simularFicha(preco, { rendimento, itens }).pipe(
      tap(c => { this.calculo = c; this.erroCalculo = ''; }),
      catchError(e => { this.erroCalculo = mensagemErro(e); return of(null); }),
    );
  }

  salvar(): void {
    const statusDesejado = this.pratoForm.value.status;
    const temItens = this.itens.length > 0;
    if (this.pratoForm.invalid || (temItens && this.fichaForm.invalid)) {
      this.form.markAllAsTouched();
      this.toast.warning('Confira os campos destacados');
      return;
    }
    if (statusDesejado === 'ATIVO' && !temItens) {
      this.toast.warning('Para ativar o prato, monte a ficha técnica com pelo menos 1 ingrediente (RN01)');
      return;
    }
    this.salvando = true;
    const dados = { ...this.pratoForm.getRawValue() };
    // RN01: o prato so pode ficar ATIVO depois que a ficha existir. Entao:
    // 1) salva o prato (como INATIVO se a ficha ainda nao existe)  2) salva a ficha  3) ativa
    const precisaAtivarDepois = statusDesejado === 'ATIVO' && !this.fichaExiste;
    if (precisaAtivarDepois) dados.status = 'INATIVO';

    this.admin.salvarPrato(this.id, dados).pipe(
      concatMap((p: Prato) => {
        this.id = p.id;
        if (!temItens) return of(p);
        const ficha = { rendimento: Number(this.fichaForm.value.rendimento), modoPreparo: this.fichaForm.value.modoPreparo, itens: this.itensValidos() };
        return this.admin.salvarFicha(p.id, ficha, this.fichaExiste).pipe(tap(() => this.fichaExiste = true));
      }),
      concatMap(() => precisaAtivarDepois ? this.admin.salvarPrato(this.id, { ...dados, status: 'ATIVO' }) : of(null)),
    ).subscribe({
      next: () => {
        this.salvando = false;
        this.toast.success('Prato e ficha técnica salvos');
        if (this.calculo?.alerta) this.toast.warning(this.calculo.alerta);
        this.router.navigate(['/admin/pratos', this.id], { replaceUrl: true });
      },
      error: e => { this.salvando = false; this.toast.error(mensagemErro(e)); },
    });
  }

  // ------------------------------------------------------------ preenchimento

  private preencherPrato(p: Prato): void {
    this.pratoForm.patchValue({
      nome: p.nome, categoriaId: p.categoriaId, descricao: p.descricao ?? '', fotoUrl: p.fotoUrl ?? '',
      precoVenda: p.precoVenda, tempoPreparoMin: p.tempoPreparoMin, status: p.status,
    });
  }

  private preencherFicha(f: FichaTecnica): void {
    this.itens.clear();
    f.itens.forEach(i => this.itens.push(this.novoItem(i)));
    this.fichaForm.patchValue({ rendimento: f.rendimento, modoPreparo: f.modoPreparo ?? '' });
    this.calculo = f;
  }
}
