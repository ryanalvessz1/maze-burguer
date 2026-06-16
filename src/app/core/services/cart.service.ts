import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Cart, CartItem } from '../../models/cart.model';

const DELIVERY_FEE = 5.99;

@Injectable({ providedIn: 'root' })
export class CartService {
  private cartSubject = new BehaviorSubject<Cart>(this.emptyCart());
  cart$ = this.cartSubject.asObservable();

  private emptyCart(): Cart {
    return { items: [], subtotal: 0, deliveryFee: DELIVERY_FEE, total: DELIVERY_FEE };
  }

  addItem(item: CartItem): void {
    const cart = this.cartSubject.value;
    const existing = cart.items.find(i => i.productId === item.productId);
    if (existing) {
      existing.quantity += item.quantity;
      existing.subtotal = existing.price * existing.quantity;
    } else {
      cart.items.push(item);
    }
    this.recalculate(cart);
  }

  updateQuantity(productId: string, quantity: number): void {
    const cart = this.cartSubject.value;
    const item = cart.items.find(i => i.productId === productId);
    if (item) {
      item.quantity = quantity;
      item.subtotal = item.price * quantity;
    }
    this.recalculate(cart);
  }

  removeItem(productId: string): void {
    const cart = this.cartSubject.value;
    cart.items = cart.items.filter(i => i.productId !== productId);
    this.recalculate(cart);
  }

  clearCart(): void {
    this.cartSubject.next(this.emptyCart());
  }

  private recalculate(cart: Cart): void {
    cart.subtotal = cart.items.reduce((sum, i) => sum + i.subtotal, 0);
    cart.deliveryFee = cart.items.length > 0 ? DELIVERY_FEE : 0;
    cart.total = cart.subtotal + cart.deliveryFee;
    this.cartSubject.next({ ...cart });
  }

  /** Atualiza a taxa de entrega calculada por zona e recalcula o total. */
  setDeliveryFee(fee: number): void {
    const cart = this.cartSubject.value;
    cart.deliveryFee = cart.items.length > 0 ? fee : 0;
    cart.total       = cart.subtotal + cart.deliveryFee;
    this.cartSubject.next({ ...cart });
  }

  getItemCount(): number {
    return this.cartSubject.value.items.reduce((sum, i) => sum + i.quantity, 0);
  }
}
