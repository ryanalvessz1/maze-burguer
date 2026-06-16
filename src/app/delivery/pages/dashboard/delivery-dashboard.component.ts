import { Component, OnInit, OnDestroy, inject, Injector, runInInjectionContext } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { Subject } from 'rxjs';
import { take, takeUntil, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { DeliveryService } from '../../../services/delivery.service';
import { Order } from '../../../models/order.model';
import { Deliverer } from '../../../models/delivery.model';

@Component({
  standalone: false,
  selector: 'app-delivery-dashboard',
  templateUrl: './delivery-dashboard.component.html',
  styleUrls: ['./delivery-dashboard.component.scss']
})
export class DeliveryDashboardComponent implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private deliveryService = inject(DeliveryService);
  private router = inject(Router);
  private firebaseAuth = inject(Auth);
  private injector = inject(Injector);
  private destroy$ = new Subject<void>();

  deliverer: Deliverer | null = null;
  currentOrder: Order | null = null;
  availableOrders: Order[] = [];
  deliveredOrders: Order[] = [];

  activeTab: 'pedidos' | 'historico' = 'pedidos';
  showConfirmModal = false;
  deliveryCodeInput = '';
  codeError = '';
  confirming = false;
  cancelling = false;
  loadingOrders = true;
  deliveryJustCompleted = false;
  lastDeliveredName = '';
  isLoading = true;

  ngOnInit(): void {
    this.firebaseAuth.authStateReady().then(() => {
      runInInjectionContext(this.injector, () => {
        const user = this.firebaseAuth.currentUser;
        if (!user) {
          this.router.navigate(['/entregador/login']);
          this.isLoading = false;
          return;
        }
        this.deliveryService.getDeliverer(user.uid)
          .pipe(take(1))
          .subscribe({
            next: (deliverer) => {
              if (!deliverer) {
                this.router.navigate(['/entregador/cadastro']);
                this.isLoading = false;
                return;
              }
              this.deliverer = deliverer;
              if (this.deliverer.status !== 'online') {
                this.deliveryService.updateStatus(this.deliverer.uid, 'online').then(() => {
                  if (this.deliverer) this.deliverer.status = 'online';
                });
              }
              this.isLoading = false;
              this.startListeners();
            },
            error: (err) => {
              console.error('[DeliveryDashboard] Error loading deliverer:', err);
              this.isLoading = false;
              this.router.navigate(['/entregador/login']);
            }
          });
      });
    }).catch(err => {
      console.error('[DeliveryDashboard] Auth state ready error:', err);
      this.isLoading = false;
      this.router.navigate(['/entregador/login']);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private startListeners(): void {
    if (!this.deliverer) return;

    runInInjectionContext(this.injector, () => {
      this.deliveryService.getCurrentOrder(this.deliverer!.uid)
        .pipe(
          takeUntil(this.destroy$),
          catchError(err => { console.error('[Entregador] getCurrentOrder error:', err); return of(null); })
        )
        .subscribe(order => this.currentOrder = order);

      this.deliveryService.getAvailableOrders()
        .pipe(
          takeUntil(this.destroy$),
          catchError(err => { console.error('[Entregador] getAvailableOrders error:', err); return of([]); })
        )
        .subscribe(orders => {
          this.availableOrders = orders;
          this.loadingOrders = false;
        });

      this.deliveryService.getDeliveredOrders(this.deliverer!.uid)
        .pipe(
          takeUntil(this.destroy$),
          catchError(err => { console.error('[Entregador] getDeliveredOrders error:', err); return of([]); })
        )
        .subscribe(orders => {
          this.deliveredOrders = orders.sort((a: any, b: any) => {
            const ta = a.deliveredAt?.toMillis?.() ?? 0;
            const tb = b.deliveredAt?.toMillis?.() ?? 0;
            return tb - ta;
          });
        });
    });
  }

  toggleOnline(): void {
    if (!this.deliverer) return;
    const newStatus = this.deliverer.status === 'online' ? 'offline' : 'online';
    this.deliveryService.updateStatus(this.deliverer.uid, newStatus)
      .then(() => {
        if (this.deliverer) this.deliverer.status = newStatus;
      });
  }

  acceptOrder(order: Order): void {
    if (!this.deliverer || this.currentOrder) return;
    this.deliveryService.acceptOrder(
      order.id!,
      this.deliverer.uid,
      this.deliverer.name
    );
    // real-time listeners update automatically
  }

  confirmPickup(): void {
    if (!this.currentOrder?.id) return;
    this.deliveryService.confirmPickup(this.currentOrder.id);
    // real-time listeners update automatically
  }

  openMaps(): void {
    if (!this.currentOrder?.address) return;
    const addr = this.currentOrder.address;
    const query = encodeURIComponent(
      addr.street + ', ' + addr.number + ', ' + addr.city
    );
    window.open(
      'https://www.google.com/maps/search/?api=1&query=' + query,
      '_blank'
    );
  }

  openConfirmModal(): void {
    this.showConfirmModal = true;
    this.deliveryCodeInput = '';
    this.codeError = '';
  }

  confirmDelivery(): void {
    if (this.deliveryCodeInput.length !== 4) return;
    if (!this.currentOrder?.deliveryCode) {
      this.codeError = 'Erro: código de entrega não encontrado.';
      return;
    }
    if (this.deliveryCodeInput !== this.currentOrder.deliveryCode) {
      this.codeError = 'Código inválido! Peça ao cliente o código correto.';
      return;
    }
    this.confirming = true;
    this.lastDeliveredName = this.currentOrder.userName || 'Cliente';
    this.deliveryService.completeDelivery(this.currentOrder.id!)
      .then(() => {
        this.confirming = false;
        this.showConfirmModal = false;
        this.deliveryJustCompleted = true;
        if (this.deliverer) {
          this.deliverer.todayDeliveries += 1;
          this.deliverer.totalDeliveries += 1;
        }
        setTimeout(() => { this.deliveryJustCompleted = false; }, 6000);
      })
      .catch(() => {
        this.confirming = false;
        this.codeError = 'Erro ao confirmar. Tente novamente.';
      });
  }

  dismissDeliverySuccess(): void {
    this.deliveryJustCompleted = false;
  }

  cancelCurrentDelivery(): void {
    if (!this.currentOrder?.id || this.cancelling) return;
    this.cancelling = true;
    this.deliveryService.cancelDelivery(this.currentOrder.id)
      .then(() => { this.cancelling = false; })
      .catch(() => { this.cancelling = false; });
  }

  getAddressShort(order: Order): string {
    const addr = order.address;
    if (!addr) return 'Endereço não informado';
    return addr.street + ', ' + addr.number;
  }

  get totalEarnings(): number {
    return this.deliveredOrders.reduce((sum, o) => sum + (o.deliveryFee || 0), 0);
  }

  formatDeliveredAt(order: any): string {
    const ts = order.deliveredAt;
    if (!ts) return '';
    const d: Date = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
      + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  goToSite(): void {
    this.router.navigate(['/']);
  }

  logout(): void {
    this.authService.signOutSilently().then(() => {
      this.router.navigate(['/entregador/login']);
    });
  }
}
