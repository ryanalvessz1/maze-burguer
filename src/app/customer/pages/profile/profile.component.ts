import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth, user } from '@angular/fire/auth';
import { Observable, Subject, combineLatest } from 'rxjs';
import { takeUntil, filter, switchMap, map } from 'rxjs/operators';
import { doc, docData, collection, collectionData, query, where, orderBy } from '@angular/fire/firestore';
import { FIRESTORE_SINGLETON } from '../../../core/services/firestore-singleton';

import { AuthService } from '../../../core/services/auth.service';
import { OrderService } from '../../../services/order.service';
import { CartService } from '../../../core/services/cart.service';
import { ToastService } from '../../../core/services/toast.service';
import { TrackingStateService } from '../../../services/tracking-state.service';
import { Order, ORDER_STATUS_LABELS } from '../../../models/order.model';
import { CartItem } from '../../../models/cart.model';
import { User } from '../../../models/user.model';

@Component({
  standalone: false,
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit, OnDestroy {
  private authService       = inject(AuthService);
  private orderService      = inject(OrderService);
  private cartService       = inject(CartService);
  private toastService      = inject(ToastService);
  private trackingState     = inject(TrackingStateService);
  private router            = inject(Router);
  private auth = inject(Auth);
  private firestore = inject(FIRESTORE_SINGLETON);
  private destroy$ = new Subject<void>();

  currentUser$ = user(this.auth);
  userData$!: Observable<User | null>;
  orders$!: Observable<Order[]>;
  activeOrderCount$!: Observable<number>;
  activeTab: 'pedidos' | 'ativo' | 'chat' = 'pedidos';
  isLoading = true;

  statusLabels = ORDER_STATUS_LABELS;

  activeStatuses = ['pending', 'accepted', 'preparing', 'ready', 'delivering'];
  deliveredStatuses = ['delivered', 'cancelled'];

  ngOnInit(): void {
    this.currentUser$.pipe(
      filter(u => !!u),
      switchMap(u => {
        this.isLoading = false;
        return this.authService.getUserData(u!.uid);
      }),
      takeUntil(this.destroy$)
    ).subscribe({
      next: (data) => {
        this.userData$ = this.authService.getUserData(this.auth.currentUser?.uid!);
      },
      error: (err) => {
        console.error('[Profile] Error loading user data:', err);
        this.isLoading = false;
      }
    });

    this.orders$ = this.currentUser$.pipe(
      filter(u => !!u),
      switchMap(u => this.orderService.getUserOrders(u!.uid)),
      takeUntil(this.destroy$)
    );

    this.activeOrderCount$ = this.orders$.pipe(
      map(orders => orders.filter(o => this.activeStatuses.includes(o.status)).length)
    );
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  getInProgressOrders(orders: Order[]): Order[] {
    return orders.filter(o => this.activeStatuses.includes(o.status));
  }

  getCompletedOrders(orders: Order[]): Order[] {
    return orders.filter(o => this.deliveredStatuses.includes(o.status));
  }

  getActiveOrder(orders: Order[]): Order | null {
    const active = this.getInProgressOrders(orders);
    return active.length > 0 ? active[0] : null;
  }

  openOrder(order: Order): void {
    if (this.activeStatuses.includes(order.status)) {
      this.router.navigate(['/acompanhar', order.id]);
    }
  }

  trackOrder(order: Order): void {
    this.trackingState.openTracking(order.id!);
    this.router.navigate(['/home'], { replaceUrl: true });
  }

  repeatOrder(order: Order): void {
    this.cartService.clearCart();
    order.items.forEach(item => {
      const cartItem: CartItem = {
        productId: item.productId,
        name:      item.name,
        price:     item.price,
        imageUrl:  item.imageUrl,
        quantity:  item.quantity,
        extras:    item.extras || [],
        note:      item.note,
        subtotal:  item.subtotal,
      };
      this.cartService.addItem(cartItem);
    });
    this.toastService.success('Itens adicionados ao carrinho!');
    this.router.navigate(['/home'], { replaceUrl: true });
  }

  getProgressPercentage(status: string): number {
    const stages = ['pending', 'accepted', 'preparing', 'ready', 'delivering', 'delivered'];
    const index = stages.indexOf(status);
    return index >= 0 ? ((index + 1) / stages.length) * 100 : 0;
  }

  logout(): void {
    this.authService.logout();
  }

  goBack(): void {
    this.router.navigate(['/home'], { replaceUrl: true });
  }
}
