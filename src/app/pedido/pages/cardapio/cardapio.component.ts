import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { Router } from '@angular/router';
import { BehaviorSubject, combineLatest, map, startWith } from 'rxjs';
import { ProductService } from '../../../services/product.service';
import { CartService } from '../../../core/services/cart.service';
import { StoreService } from '../../../services/store.service';
import { ToastService } from '../../../core/services/toast.service';
import { Product, Category } from '../../../models/product.model';

@Component({
  standalone: false,
  selector: 'app-cardapio',
  templateUrl: './cardapio.component.html',
  styleUrls: ['./cardapio.component.scss']
})
export class CardapioComponent implements OnInit {
  private productService = inject(ProductService);
  private cartService    = inject(CartService);
  private storeService   = inject(StoreService);
  private toastService   = inject(ToastService);
  private router         = inject(Router);
  private destroyRef     = inject(DestroyRef);

  categories: Category[] = [];
  filteredProducts: Product[] = [];
  cartCount = 0;

  search      = new FormControl('');
  private cat$ = new BehaviorSubject<string>('');
  isStoreOpen = true;

  get selectedCat() { return this.cat$.value; }

  ngOnInit(): void {
    this.productService.getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(cats => this.categories = cats);

    combineLatest([
      this.productService.getProducts(),
      this.search.valueChanges.pipe(startWith('')),
      this.cat$
    ]).pipe(
      map(([prods, s, cat]) => {
        let f = prods;
        if (cat) f = f.filter(p => p.categoryId === cat);
        if (s?.trim()) {
          const t = s.toLowerCase();
          f = f.filter(p => p.name.toLowerCase().includes(t) || p.description.toLowerCase().includes(t));
        }
        return f;
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(p => this.filteredProducts = p);

    this.cartService.cart$.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cartCount = this.cartService.getItemCount());

    this.storeService.isOpen().pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(open => this.isStoreOpen = open);
  }

  selectCat(id: string): void {
    this.cat$.next(this.cat$.value === id ? '' : id);
  }

  abrirProduto(id: string): void {
    this.router.navigate(['/produto', id]);
  }

  irCarrinho(): void {
    this.router.navigate(['/carrinho']);
  }
}
