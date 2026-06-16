import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CartService } from '../../../core/services/cart.service';

@Component({
  standalone: false,
  selector: 'app-carrinho-pedido',
  templateUrl: './carrinho-pedido.component.html',
  styleUrls: ['./carrinho-pedido.component.scss']
})
export class CarrinhoPedidoComponent {
  private cartService = inject(CartService);
  private router      = inject(Router);

  cart$ = this.cartService.cart$;
  readonly MIN_ORDER = 20;

  updateQty(productId: string, qty: number): void {
    if (qty < 1) this.cartService.removeItem(productId);
    else this.cartService.updateQuantity(productId, qty);
  }

  remove(id: string): void { this.cartService.removeItem(id); }

  finalizar(): void { this.router.navigate(['/endereco']); }

  voltar(): void { this.router.navigate(['/cardapio']); }
}
