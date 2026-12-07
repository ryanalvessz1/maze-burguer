import { Pipe, PipeTransform } from '@angular/core';
import { STATUS_PEDIDO_LABEL, StatusPedido } from '../../core/models';

/** Uso: {{ pedido.status | statusPedido }}  ->  "Em preparo" */
@Pipe({ name: 'statusPedido', standalone: false })
export class StatusPedidoPipe implements PipeTransform {
  transform(status: StatusPedido | null | undefined): string {
    return status ? STATUS_PEDIDO_LABEL[status] ?? status : '';
  }
}
