import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, Subscription, interval, combineLatest } from 'rxjs';
import { map, take } from 'rxjs/operators';
import { OrderService } from '../../../services/order.service';
import { ToastService } from '../../../core/services/toast.service';
import { Order, ORDER_STATUS_LABELS, OrderStatus } from '../../../models/order.model';

type FilterTab = 'all' | 'pending' | 'preparing' | 'ready' | 'delivering' | 'delivered';

@Component({
  standalone: false,
  selector: 'app-kitchen',
  templateUrl: './kitchen.component.html',
  styleUrls: ['./kitchen.component.scss']
})
export class KitchenComponent implements OnInit, OnDestroy {
  private orderService = inject(OrderService);
  private toastService = inject(ToastService);
  private router       = inject(Router);

  allOrders$!: Observable<Order[]>;
  filteredOrders$!: Observable<Order[]>;

  statusLabels = ORDER_STATUS_LABELS;
  activeFilter: FilterTab = 'all';
  now = new Date();
  updating: string[] = [];
  lastUpdated = 0;
  lastUpdatedText = 'agora';

  private knownIds     = new Set<string>();
  private initialized  = false;
  private timeSub!: Subscription;
  private ordersSub!: Subscription;

  // Métricas do dia
  totalToday    = 0;
  inPrep        = 0;
  avgTime       = 0;
  completedToday = 0;

  // Validação de código de entrega
  deliveryCodeModal: string | null = null;
  deliveryCodeInput = '';
  deliveryCodeError = '';
  cleaning = false;
  clearingAll = false;

  // Colunas Kanban: 4 estágios
  readonly kanbanColumns = [
    { status: 'pending' as OrderStatus, title: 'Novos', color: '#f59e0b' },
    { status: 'accepted' as OrderStatus, title: 'Aceitos', color: '#10b981' },
    { status: 'preparing' as OrderStatus, title: 'Preparando', color: '#3b82f6' },
    { status: 'ready' as OrderStatus, title: 'Prontos', color: '#FF6B00' },
  ];

  readonly statusConfig: Record<string, { color: string; btnLabel: string; btnIcon: string; nextStatus: OrderStatus | null }> = {
    pending:    { color: '#f59e0b', btnLabel: 'Aceitar', btnIcon: '✓', nextStatus: 'accepted' },
    accepted:   { color: '#10b981', btnLabel: 'Iniciar Preparo', btnIcon: '◎', nextStatus: 'preparing' },
    preparing:  { color: '#3b82f6', btnLabel: 'Marcar Pronto', btnIcon: '✓', nextStatus: 'ready' },
    ready:      { color: '#FF6B00', btnLabel: 'Aguardando Entregador', btnIcon: '▶', nextStatus: null },
    delivering: { color: '#8b5cf6', btnLabel: 'Confirmar Entrega', btnIcon: '★', nextStatus: 'delivered' },
    delivered:  { color: '#6b7280', btnLabel: '',                     btnIcon: '',   nextStatus: null },
    cancelled:  { color: '#ef4444', btnLabel: '',                     btnIcon: '',   nextStatus: null },
  };

  ngOnInit(): void {
    this.allOrders$ = this.orderService.getAllOrders();
    this.buildFiltered();
    this.watchNewOrders();

    this.timeSub = interval(1000).subscribe(() => {
      this.now = new Date();
      this.lastUpdated++;
      this.lastUpdatedText = this.lastUpdated < 60
        ? `há ${this.lastUpdated}s`
        : `há ${Math.floor(this.lastUpdated / 60)}min`;
    });
  }

  ngOnDestroy(): void {
    this.timeSub?.unsubscribe();
    this.ordersSub?.unsubscribe();
  }

  private buildFiltered(): void {
    this.filteredOrders$ = this.allOrders$.pipe(
      map(orders => {
        this.updateMetrics(orders);
        return orders;
      })
    );
  }

  getOrdersByStatus(status: OrderStatus): Observable<Order[]> {
    return this.filteredOrders$!.pipe(
      map(orders => orders.filter(o => o.status === status))
    );
  }

  private watchNewOrders(): void {
    this.ordersSub = this.allOrders$.subscribe(orders => {
      this.lastUpdated = 0;

      if (!this.initialized) {
        // Primeira emissão: apenas registra os IDs existentes, sem notificar
        orders.forEach(o => { if (o.id) this.knownIds.add(o.id); });
        this.initialized = true;
        return;
      }

      // Emissões seguintes: só notifica pedidos genuinamente novos
      orders.forEach(o => {
        if (o.id && !this.knownIds.has(o.id)) {
          this.toastService.info(`Novo pedido #${o.id.substring(0, 8).toUpperCase()}!`);
          this.playBeep();
        }
        if (o.id) this.knownIds.add(o.id);
      });
    });
  }

  private updateMetrics(orders: Order[]): void {
    const today = new Date().toDateString();
    const todayOrders = orders.filter(o => {
      const d = o.createdAt?.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
      return d.toDateString() === today;
    });
    this.totalToday     = todayOrders.length;
    this.inPrep         = orders.filter(o => o.status === 'preparing').length;
    this.completedToday = todayOrders.filter(o => o.status === 'delivered').length;

    const deliveredToday = todayOrders.filter(o => o.status === 'delivered' && o.createdAt && o.updatedAt);
    if (deliveredToday.length > 0) {
      const totalMin = deliveredToday.reduce((sum, o) => {
        const created = o.createdAt.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
        const updated = o.updatedAt.toDate ? o.updatedAt.toDate() : new Date(o.updatedAt);
        return sum + Math.max(0, Math.floor((updated.getTime() - created.getTime()) / 60000));
      }, 0);
      this.avgTime = Math.round(totalMin / deliveredToday.length);
    } else {
      this.avgTime = 0;
    }
  }

  private playBeep(): void {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.4);
    } catch {}
  }

  setFilter(f: FilterTab): void {
    this.activeFilter = f;
    this.buildFiltered();
  }

  getCount(orders: Order[], statuses: OrderStatus[]): number {
    if (!statuses.length) return orders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length;
    return orders.filter(o => statuses.includes(o.status)).length;
  }

  async advanceStatus(order: Order): Promise<void> {
    const cfg = this.statusConfig[order.status];
    if (!cfg?.nextStatus || !order.id) return;
    this.updating.push(order.id);
    await this.orderService.updateOrderStatus(order.id, cfg.nextStatus);
    this.updating = this.updating.filter(id => id !== order.id);
    this.toastService.success(`#${order.id.substring(0,8).toUpperCase()} → ${this.statusLabels[cfg.nextStatus]}`);
  }

  isUpdating(id: string): boolean { return this.updating.includes(id); }

  getElapsedMin(createdAt: any): number {
    if (!createdAt) return 0;
    const d = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
    return Math.floor((this.now.getTime() - d.getTime()) / 60000);
  }

  getUrgencyClass(min: number): string {
    if (min < 10) return 'urgent-ok';
    if (min < 20) return 'urgent-warn';
    return 'urgent-crit';
  }

  getUrgencyPct(min: number): number {
    return Math.min(100, (min / 30) * 100);
  }

  getOrderById(orders: Order[], id: string): Order | undefined {
    return orders.find(o => o.id === id);
  }

  formatTime(createdAt: any): string {
    if (!createdAt) return '';
    const d = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  openDeliveryCodeValidation(orderId: string): void {
    this.deliveryCodeModal = orderId;
    this.deliveryCodeInput = '';
    this.deliveryCodeError = '';
  }

  closeDeliveryCodeModal(): void {
    this.deliveryCodeModal = null;
    this.deliveryCodeInput = '';
    this.deliveryCodeError = '';
  }

  async validateAndCompleteDelivery(order: Order): Promise<void> {
    if (!order.id || !order.deliveryCode) return;
    this.deliveryCodeError = '';

    if (this.deliveryCodeInput.trim() !== order.deliveryCode) {
      this.deliveryCodeError = 'Código incorreto. Verifique e tente novamente.';
      return;
    }

    this.updating.push(order.id);
    try {
      await this.orderService.updateOrderStatus(order.id, 'delivered');
      this.toastService.success(`Entrega confirmada! #${order.id.substring(0,8).toUpperCase()}`);
      this.closeDeliveryCodeModal();
    } catch {
      this.toastService.error('Erro ao confirmar entrega.');
    }
    this.updating = this.updating.filter(id => id !== order.id);
  }

  async cleanupOrders(): Promise<void> {
    if (!confirm('Remover todos os pedidos entregues e cancelados?')) return;
    this.cleaning = true;
    try {
      const count = await this.orderService.deleteDeliveredOrders();
      this.toastService.success(`${count} pedido(s) removido(s).`);
    } catch {
      this.toastService.error('Erro ao limpar pedidos.');
    } finally {
      this.cleaning = false;
    }
  }

  async clearAllOrders(): Promise<void> {
    if (!confirm('Remover TODOS os pedidos do sistema? Esta ação não pode ser desfeita.')) return;
    this.clearingAll = true;
    try {
      const count = await this.orderService.deleteAllOrders();
      this.toastService.success(`${count} pedido(s) removido(s) com sucesso.`);
    } catch {
      this.toastService.error('Erro ao remover pedidos.');
    } finally {
      this.clearingAll = false;
    }
  }

  goBack(): void { this.router.navigate(['/admin/home']); }
}
