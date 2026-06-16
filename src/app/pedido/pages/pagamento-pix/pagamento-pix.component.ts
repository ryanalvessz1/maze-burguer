import { ChangeDetectorRef, Component, inject, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { doc, updateDoc } from '@angular/fire/firestore';
import { FIRESTORE_SINGLETON } from '../../../core/services/firestore-singleton';
import { CartService } from '../../../core/services/cart.service';
import { OrderService } from '../../../services/order.service';
import { AuthService } from '../../../core/services/auth.service';
import { PixService, PixGerado } from '../../../services/pix.service';
import { ToastService } from '../../../core/services/toast.service';
import { firstValueFrom } from 'rxjs';

@Component({
  standalone: false,
  selector: 'app-pagamento-pix',
  templateUrl: './pagamento-pix.component.html',
  styleUrls: ['./pagamento-pix.component.scss']
})
export class PagamentoPixComponent implements OnInit, OnDestroy {
  private cartService  = inject(CartService);
  private orderService = inject(OrderService);
  private authService  = inject(AuthService);
  private pixService   = inject(PixService);
  private toastService = inject(ToastService);
  private router       = inject(Router);
  private auth         = inject(Auth);
  private firestore    = inject(FIRESTORE_SINGLETON);
  private cdr          = inject(ChangeDetectorRef);

  pix: PixGerado | null = null;
  loadingPix   = true;
  copiado      = false;
  confirmando  = false;
  errorMsg     = '';

  // Polling a cada 5s para verificar pagamento
  private pollInterval?: any;

  async ngOnInit(): Promise<void> {
    const cart = await firstValueFrom(this.cartService.cart$);
    if (!cart.items.length) { this.router.navigate(['/carrinho']); return; }

    try {
      this.pix = await this.pixService.gerarPix(cart.total, 'Pedido Maze Burger');
      // Inicia polling real para verificar pagamento via webhook/BB API
      this.pollInterval = setInterval(() => this.verificarPagamento(), 5000);
    } catch {
      this.errorMsg = 'Erro ao gerar PIX. Tente novamente.';
    } finally {
      this.loadingPix = false;
      this.cdr.detectChanges();
    }
  }

  ngOnDestroy(): void {
    clearInterval(this.pollInterval);
  }

  private async verificarPagamento(): Promise<void> {
    if (!this.pix || this.confirmando) return;
    const pago = await this.pixService.verificarPagamento(this.pix.txid);
    if (pago) {
      clearInterval(this.pollInterval);
      await this.criarPedido();
    }
  }

  /** Botão usado em desenvolvimento para simular confirmação do pagamento */
  async simularPagamento(): Promise<void> {
    clearInterval(this.pollInterval);
    await this.criarPedido();
  }

  private async criarPedido(): Promise<void> {
    this.confirmando = true;
    this.cdr.detectChanges();
    const user = this.auth.currentUser;
    if (!user) { this.router.navigate(['/auth/login']); return; }

    let pedidoId: string = '';

    try {
      const [cart, userData] = await Promise.all([
        firstValueFrom(this.cartService.cart$),
        firstValueFrom(this.authService.getUserData(user.uid))
      ]);

      const enderecoRaw = sessionStorage.getItem('maze_endereco');
      const freteRaw    = sessionStorage.getItem('maze_frete');
      const draftId     = sessionStorage.getItem('maze_draft_id');
      const endereco    = enderecoRaw ? JSON.parse(enderecoRaw) : {};
      const frete       = freteRaw    ? JSON.parse(freteRaw)    : null;

      const payload: any = {
        userId:          user.uid,
        userName:        (userData as any)?.name ?? '',
        status:          'pending' as const,
        items:           cart.items.map(i => ({ ...i })),
        address:         { ...endereco, userId: user.uid },
        subtotal:        cart.subtotal,
        deliveryFee:     frete?.valor ?? cart.deliveryFee,
        total:           cart.subtotal + (frete?.valor ?? cart.deliveryFee),
        paymentMethod:   'pix' as const,
        paymentStatus:   'paid' as const,
        deliveryCode:    this.generateDeliveryCode(),
        createdAt:       new Date(),
        updatedAt:       new Date()
      };

      const payloadFinal = {
        ...payload,
        status: 'pending' as const,
        updatedAt: new Date()
      };

      if (draftId) {
        console.log('[DEBUG] Atualizando draft', draftId, 'para pending', payloadFinal);
        await updateDoc(doc(this.firestore, 'orders', draftId), payloadFinal);
        console.log('[DEBUG] Draft atualizado com sucesso para pending');
        pedidoId = draftId;
      } else {
        console.log('[DEBUG] Criando novo pedido', payloadFinal);
        const ref = await this.orderService.createOrder(payloadFinal);
        pedidoId = ref.id;
        console.log('[DEBUG] Novo pedido criado:', pedidoId);
      }

      this.cartService.clearCart();
      sessionStorage.removeItem('maze_endereco');
      sessionStorage.removeItem('maze_frete');
      sessionStorage.removeItem('maze_draft_id');
      this.toastService.success('Pagamento confirmado! Pedido criado.');
      console.log('[DEBUG] Navegando para /acompanhar/' + pedidoId);
      this.confirmando = false;
      this.cdr.detectChanges();
      setTimeout(() => {
        this.router.navigate(['/acompanhar', pedidoId]).then(success => {
          console.log('[DEBUG] Navegação bem-sucedida:', success);
        }).catch(err => {
          console.error('[ERROR] Erro na navegação:', err);
        });
      }, 500);
    } catch (error) {
      console.error('[ERROR] Erro ao criar pedido:', error);
      this.errorMsg = 'Erro ao criar pedido. Tente novamente.';
      this.confirmando = false;
      this.cdr.detectChanges();
    }
  }

  copiar(): void {
    if (!this.pix) return;
    navigator.clipboard.writeText(this.pix.copiaCola);
    this.copiado = true;
    this.toastService.success('Código PIX copiado!');
    setTimeout(() => { this.copiado = false; this.cdr.detectChanges(); }, 2500);
  }

  private generateDeliveryCode(): string {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  voltar(): void { this.router.navigate(['/endereco']); }

  get isLocalhost(): boolean {
    return typeof window !== 'undefined' && window.location.hostname === 'localhost';
  }
}
