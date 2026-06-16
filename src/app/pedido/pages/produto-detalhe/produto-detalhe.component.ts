import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductService } from '../../../services/product.service';
import { CartService } from '../../../core/services/cart.service';
import { ToastService } from '../../../core/services/toast.service';
import { Product } from '../../../models/product.model';

@Component({
  standalone: false,
  selector: 'app-produto-detalhe',
  templateUrl: './produto-detalhe.component.html',
  styleUrls: ['./produto-detalhe.component.scss']
})
export class ProdutoDetalheComponent implements OnInit {
  private route          = inject(ActivatedRoute);
  private router         = inject(Router);
  private productService = inject(ProductService);
  private cartService    = inject(CartService);
  private toastService   = inject(ToastService);

  produto: Product | null = null;
  qty = 1;
  obs = '';

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.productService.getProduct(id).subscribe(p => this.produto = p);
  }

  adicionar(): void {
    if (!this.produto || this.produto.outOfStock) return;
    this.cartService.addItem({
      productId: this.produto.id!,
      name:      this.produto.name,
      price:     this.produto.price,
      imageUrl:  this.produto.imageUrl,
      quantity:  this.qty,
      extras:    [],
      note:      this.obs,
      subtotal:  this.produto.price * this.qty
    });
    this.toastService.success(`${this.produto.name} adicionado ao carrinho!`);
    this.router.navigate(['/carrinho']);
  }

  voltar(): void { this.router.navigate(['/cardapio']); }
}
