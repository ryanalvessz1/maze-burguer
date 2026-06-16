import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { addDoc, collection, doc, updateDoc } from '@angular/fire/firestore';
import { FIRESTORE_SINGLETON } from '../../../core/services/firestore-singleton';
import { firstValueFrom } from 'rxjs';

import { CepService, FreteInfo } from '../../../services/cep.service';
import { CartService }           from '../../../core/services/cart.service';
import { StoreService }          from '../../../services/store.service';
import { ToastService }          from '../../../core/services/toast.service';

@Component({
  standalone: false,
  selector: 'app-endereco-pedido',
  templateUrl: './endereco-pedido.component.html',
  styleUrls: ['./endereco-pedido.component.scss']
})
export class EnderecoComponent implements OnInit {
  private fb           = inject(FormBuilder);
  private cepService   = inject(CepService);
  private cartService  = inject(CartService);
  private storeService = inject(StoreService);
  private toastService = inject(ToastService);
  private router       = inject(Router);
  private firestore    = inject(FIRESTORE_SINGLETON);
  private auth         = inject(Auth);
  private cdr          = inject(ChangeDetectorRef);

  loadingCep = false;
  saving     = false;
  cepError   = '';
  freteInfo: FreteInfo | null = null;

  form = this.fb.group({
    cep:          ['', [Validators.required, Validators.minLength(8)]],
    street:       ['', Validators.required],
    number:       ['', Validators.required],
    complement:   [''],
    neighborhood: ['', Validators.required],
    city:         ['', Validators.required],
    state:        ['', Validators.required]
  });

  ngOnInit(): void {
    // Restaura endereço anterior se o usuário voltar ao step
    const savedAddr  = sessionStorage.getItem('maze_endereco');
    const savedFrete = sessionStorage.getItem('maze_frete');
    if (savedAddr)  { try { this.form.patchValue(JSON.parse(savedAddr)); }  catch {} }
    if (savedFrete) { try { this.freteInfo = JSON.parse(savedFrete); }       catch {} }

    // Restaura fee no CartService caso haja frete salvo
    if (this.freteInfo) {
      this.cartService.setDeliveryFee(this.freteInfo.valor);
    }
  }

  async onCepInput(value: string): Promise<void> {
    const cep = value.replace(/\D/g, '');
    if (cep.length !== 8) return;

    this.loadingCep = true;
    this.cepError   = '';
    this.freteInfo  = null;

    try {
      // ── 1. Buscar endereço via ViaCEP ──────────────────────────────
      const dados = await firstValueFrom(this.cepService.buscarCep(cep));

      this.form.patchValue({
        street:       dados.logradouro,
        neighborhood: dados.bairro,
        city:         dados.localidade,
        state:        dados.uf
      });

      // ── 2. Calcular frete por zona ─────────────────────────────────
      const settings = await firstValueFrom(this.storeService.getSettings());

      this.freteInfo = this.cepService.calcularFrete(
        dados.bairro,
        dados.localidade,
        settings.neighborhoods,
        'São Paulo'   // cidade base da loja (pode vir de settings)
      );

      // ── 3. Atualizar CartService com o frete calculado ─────────────
      this.cartService.setDeliveryFee(this.freteInfo.valor);

    } catch {
      this.cepError = 'CEP não encontrado ou inválido';
    } finally {
      this.loadingCep = false;
      this.cdr.detectChanges();
    }
  }

  async submit(): Promise<void> {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    if (!this.freteInfo) {
      this.cepError = 'Consulte um CEP válido para calcular o frete';
      return;
    }

    this.saving = true;
    const uid = this.auth.currentUser?.uid ?? '';

    try {
      const endereco = { ...this.form.value, userId: uid };

      // ── 4. Salvar endereço + frete no Firestore ────────────────────
      const draftExistente = sessionStorage.getItem('maze_draft_id');

      if (draftExistente) {
        // Atualiza rascunho já criado (usuário voltou e corrigiu endereço)
        await updateDoc(doc(this.firestore, 'orders', draftExistente), {
          deliveryAddress:  endereco,
          deliveryFee:      this.freteInfo.valor,
          updatedAt:        new Date()
        });
      } else {
        // Cria rascunho do pedido com endereço e frete
        const ref = await addDoc(collection(this.firestore, 'orders'), {
          status:           'draft',
          userId:           uid,
          deliveryAddress:  endereco,
          deliveryFee:      this.freteInfo.valor,
          createdAt:        new Date(),
          updatedAt:        new Date()
        });
        sessionStorage.setItem('maze_draft_id', ref.id);
      }

      // ── 5. Persistir em sessionStorage para steps seguintes ────────
      sessionStorage.setItem('maze_endereco', JSON.stringify(endereco));
      sessionStorage.setItem('maze_frete',    JSON.stringify(this.freteInfo));

      this.router.navigate(['/pagamento']);

    } catch {
      this.toastService.error('Erro ao salvar endereço. Tente novamente.');
    } finally {
      this.saving = false;
      this.cdr.detectChanges();
    }
  }

  voltar(): void {
    this.router.navigate(['/carrinho']);
  }

  get f() { return this.form.controls; }
}
