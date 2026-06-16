import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { OrderService } from '../../../../services/order.service';
import { Order, ORDER_STATUS_LABELS } from '../../../../models/order.model';

@Component({
  standalone: false,
  selector: 'app-order-list',
  templateUrl: './order-list.component.html',
  styleUrls: ['./order-list.component.scss']
})
export class OrderListComponent implements OnInit {
  private orderService = inject(OrderService);
  private router = inject(Router);

  orders$!: Observable<Order[]>;
  statusLabels = ORDER_STATUS_LABELS;
  filter: 'all' | 'active' | 'delivered' = 'all';

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    if (this.filter === 'active') {
      this.orders$ = this.orderService.getActiveOrders();
    } else {
      this.orders$ = this.orderService.getAllOrders();
    }
  }

  setFilter(f: 'all' | 'active' | 'delivered'): void {
    this.filter = f;
    this.loadOrders();
  }

  viewOrder(id: string): void {
    this.router.navigate(['/admin/pedidos', id]);
  }

  novoPedido(): void {
    this.router.navigate(['/admin/pedidos/novo']);
  }

  goBack(): void {
    this.router.navigate(['/admin/home']);
  }
}

