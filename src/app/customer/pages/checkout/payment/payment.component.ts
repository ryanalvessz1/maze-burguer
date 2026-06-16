import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { CartService } from '../../../../core/services/cart.service';
import { OrderService } from '../../../../services/order.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { Order, PaymentMethod } from '../../../../models/order.model';
import { combineLatest, firstValueFrom } from 'rxjs';

@Component({
  standalone: false,
  selector: 'app-payment',
  templateUrl: './payment.component.html',
  styleUrls: ['./payment.component.scss']
})
export class PaymentComponent implements OnInit {
  private cartService = inject(CartService);
  private orderService = inject(OrderService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private auth = inject(Auth);
  private router = inject(Router);

  cart$ = this.cartService.cart$;

  // Extras
  talher = false;
  guardanapo = true;
  canudo = false;

  // Pagamento
  paymentMethod: PaymentMethod = 'pix';
  payOnDelivery = false;
  pixCode = '';
  copied = false;

  loading = false;
  orderCreated = false;
  orderId = '';

  paymentMethods = [
    { value: 'pix',     label: 'PIX',        icon: 'PIX' },
    { value: 'credit',  label: 'Crédito',    icon: 'CRD' },
    { value: 'debit',   label: 'Débito',     icon: 'DEB' },
    { value: 'machine', label: 'Maquininha', icon: 'MAQ' },
    { value: 'cash',    label: 'Dinheiro',   icon: 'DIN' },
  ];

  ngOnInit(): void {
    this.pixCode = this.generatePixCode();
  }

  private generatePixCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'MAZEPIX';
    for (let i = 0; i < 25; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  selectPayment(method: PaymentMethod): void {
    this.paymentMethod = method;
    if (method === 'pix') this.payOnDelivery = false;
    if (method === 'machine' || method === 'cash') this.payOnDelivery = true;
  }

  copyCode(): void {
    navigator.clipboard.writeText(this.pixCode);
    this.copied = true;
    this.toastService.success('Código PIX copiado!');
    setTimeout(() => this.copied = false, 2000);
  }

  async confirmOrder(): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) return;
    this.loading = true;

    const addressRaw = sessionStorage.getItem('maze_address');
    const address = addressRaw ? JSON.parse(addressRaw) : {};

    try {
      const [cart, userData] = await firstValueFrom(
        combineLatest([this.cart$, this.authService.getUserData(user.uid)])
      );

      const deliveryCode = '3404';

      const order: Order = {
        userId: user.uid,
        userName: userData?.name || '',
        status: 'pending',
        items: cart.items.map(i => ({
          productId: i.productId, name: i.name, price: i.price,
          imageUrl: i.imageUrl, quantity: i.quantity,
          extras: i.extras || [], note: i.note, subtotal: i.subtotal
        })),
        address: { ...address, userId: user.uid, isDefault: false },
        subtotal: cart.subtotal,
        deliveryFee: cart.deliveryFee,
        total: cart.total,
        paymentMethod: this.paymentMethod,
        payOnDelivery: this.payOnDelivery,
        paymentStatus: 'pending',
        pixCode: this.paymentMethod === 'pix' ? this.pixCode : undefined,
        deliveryCode,
        extras: { talher: this.talher, guardanapo: this.guardanapo, canudo: this.canudo }
      };

      const ref = await this.orderService.createOrder(order);
      this.orderId = ref.id;
      this.cartService.clearCart();
      sessionStorage.removeItem('maze_address');
      this.loading = false;
      this.orderCreated = true;
      this.toastService.success('Pedido confirmado!');
      setTimeout(() => this.router.navigate(['/home/pedido', this.orderId]), 1500);
    } catch {
      this.loading = false;
      this.toastService.error('Erro ao confirmar pedido. Verifique sua conexão e tente novamente.');
    }
  }

  goBack(): void { this.router.navigate(['/home/checkout/endereco']); }
}

