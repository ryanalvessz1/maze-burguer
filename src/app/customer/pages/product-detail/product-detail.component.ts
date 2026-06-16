import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { ProductService } from '../../../services/product.service';
import { CartService } from '../../../core/services/cart.service';
import { Product, Extra } from '../../../models/product.model';
import { CartItem } from '../../../models/cart.model';

@Component({
  standalone: false,
  selector: 'app-product-detail',
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.scss']
})
export class ProductDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private productService = inject(ProductService);
  private cartService = inject(CartService);

  product$!: Observable<Product>;
  quantity = 1;
  selectedExtras: Extra[] = [];
  note = '';
  added = false;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.product$ = this.productService.getProduct(id);
  }

  toggleExtra(extra: Extra): void {
    const idx = this.selectedExtras.findIndex(e => e.name === extra.name);
    if (idx >= 0) {
      this.selectedExtras.splice(idx, 1);
    } else {
      this.selectedExtras.push(extra);
    }
  }

  isExtraSelected(extra: Extra): boolean {
    return this.selectedExtras.some(e => e.name === extra.name);
  }

  calcTotal(product: Product): number {
    const extrasTotal = this.selectedExtras.reduce((sum, e) => sum + e.price, 0);
    return (product.price + extrasTotal) * this.quantity;
  }

  addToCart(product: Product): void {
    const extrasTotal = this.selectedExtras.reduce((sum, e) => sum + e.price, 0);
    const item: CartItem = {
      productId: product.id!,
      name: product.name,
      price: product.price + extrasTotal,
      imageUrl: product.imageUrl,
      quantity: this.quantity,
      extras: [...this.selectedExtras],
      note: this.note,
      subtotal: (product.price + extrasTotal) * this.quantity
    };
    this.cartService.addItem(item);
    this.added = true;
    setTimeout(() => this.router.navigate(['/home/carrinho']), 800);
  }

  goBack(): void {
    this.router.navigate(['/home']);
  }
}

