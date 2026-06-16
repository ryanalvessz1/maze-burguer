import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CartService } from '../../../core/services/cart.service';

@Component({
  standalone: false,
  selector: 'app-cart',
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.scss']
})
export class CartComponent {
  private cartService = inject(CartService);
  private router = inject(Router);

  cart$ = this.cartService.cart$;

  updateQty(productId: string, qty: number): void {
    if (qty < 1) {
      this.cartService.removeItem(productId);
    } else {
      this.cartService.updateQuantity(productId, qty);
    }
  }

  remove(productId: string): void {
    this.cartService.removeItem(productId);
  }

  checkout(): void {
    this.router.navigate(['/home/checkout/endereco']);
  }

  goBack(): void {
    this.router.navigate(['/home']);
  }
}

