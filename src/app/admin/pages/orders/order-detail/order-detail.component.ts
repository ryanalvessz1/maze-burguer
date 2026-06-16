import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { OrderService } from '../../../../services/order.service';
import { Order, ORDER_STATUS_LABELS, ORDER_STATUS_STEPS, OrderStatus } from '../../../../models/order.model';

@Component({
  standalone: false,
  selector: 'app-order-detail',
  templateUrl: './order-detail.component.html',
  styleUrls: ['./order-detail.component.scss']
})
export class OrderDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private orderService = inject(OrderService);

  order$!: Observable<Order>;
  statusLabels = ORDER_STATUS_LABELS;
  statusSteps = ORDER_STATUS_STEPS;
  updating = false;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.order$ = this.orderService.getOrder(id);
  }

  updateStatus(orderId: string, status: OrderStatus): void {
    this.updating = true;
    this.orderService.updateOrderStatus(orderId, status).then(() => {
      this.updating = false;
    });
  }

  nextStatus(current: OrderStatus): OrderStatus | null {
    const idx = ORDER_STATUS_STEPS.indexOf(current);
    return idx < ORDER_STATUS_STEPS.length - 1 ? ORDER_STATUS_STEPS[idx + 1] : null;
  }

  goBack(): void { this.router.navigate(['/admin/pedidos']); }
}

