import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { OrderService } from '../../../services/order.service';
import { Order, ORDER_STATUS_LABELS, ORDER_STATUS_STEPS, OrderStatus } from '../../../models/order.model';

@Component({
  standalone: false,
  selector: 'app-order-tracking',
  templateUrl: './order-tracking.component.html',
  styleUrls: ['./order-tracking.component.scss']
})
export class OrderTrackingComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private orderService = inject(OrderService);

  order$!: Observable<Order>;
  statusLabels = ORDER_STATUS_LABELS;
  statusSteps = ORDER_STATUS_STEPS;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.order$ = this.orderService.getOrder(id);
  }

  getStepIndex(status: OrderStatus): number {
    return this.statusSteps.indexOf(status);
  }

  isStepDone(step: OrderStatus, currentStatus: OrderStatus): boolean {
    return this.getStepIndex(step) <= this.getStepIndex(currentStatus);
  }

  goToReview(orderId: string): void {
    this.router.navigate(['/home/avaliar', orderId]);
  }

  goHome(): void {
    this.router.navigate(['/home']);
  }

  getStatusIcon(status: OrderStatus): string {
    const icons: Record<OrderStatus, string> = {
      pending: '○',
      accepted: '◉',
      preparing: '◉',
      ready: '◉',
      delivering: '◉',
      delivered: '✓',
      cancelled: '✕'
    };
    return icons[status] || '○';
  }

  getEstimatedTime(status: OrderStatus): string {
    const times: Partial<Record<OrderStatus, string>> = {
      pending: '~5 min',
      accepted: '~15 min',
      preparing: '~15 min',
      ready: '~5 min',
      delivering: '~15 min',
      delivered: 'Entregue!'
    };
    return times[status] || '';
  }
}

