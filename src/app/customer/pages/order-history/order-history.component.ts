import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { Auth } from '@angular/fire/auth';
import { OrderService } from '../../../services/order.service';
import { CartService } from '../../../core/services/cart.service';
import { ToastService } from '../../../core/services/toast.service';
import { Order, ORDER_STATUS_LABELS } from '../../../models/order.model';
import { CartItem } from '../../../models/cart.model';

@Component({
  standalone: false,
  selector: 'app-order-history',
  templateUrl: './order-history.component.html',
  styleUrls: ['./order-history.component.scss']
})
export class OrderHistoryComponent implements OnInit {
  private auth = inject(Auth);
  private orderService = inject(OrderService);
  private cartService = inject(CartService);
  private toastService = inject(ToastService);
  private router = inject(Router);

  orders$!: Observable<Order[]>;
  statusLabels = ORDER_STATUS_LABELS;

  ngOnInit(): void {
    const uid = this.auth.currentUser?.uid;
    if (uid) this.orders$ = this.orderService.getUserOrders(uid);
  }

  trackOrder(id: string): void {
    this.router.navigate(['/home/pedido', id]);
  }

  repeatOrder(order: Order): void {
    this.cartService.clearCart();
    order.items.forEach(item => {
      const cartItem: CartItem = {
        productId: item.productId,
        name: item.name,
        price: item.price,
        imageUrl: item.imageUrl,
        quantity: item.quantity,
        extras: item.extras || [],
        note: item.note,
        subtotal: item.subtotal
      };
      this.cartService.addItem(cartItem);
    });
    this.toastService.success('Itens adicionados ao carrinho!');
    this.router.navigate(['/home/carrinho']);
  }

  goBack(): void { this.router.navigate(['/home']); }
}

