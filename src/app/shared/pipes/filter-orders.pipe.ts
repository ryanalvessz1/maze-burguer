import { Pipe, PipeTransform } from '@angular/core';
import { Order, OrderStatus } from '../../models/order.model';

@Pipe({
  name: 'filter',
  standalone: true
})
export class FilterOrdersPipe implements PipeTransform {
  transform(orders: Order[], status: OrderStatus): Order[] {
    if (!orders) return [];
    return orders.filter(o => o.status === status);
  }
}
