import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Subject, combineLatest } from 'rxjs';
import { takeUntil, switchMap } from 'rxjs/operators';
import { ProductService } from '../../../../services/product.service';
import { Product } from '../../../../models/product.model';

@Component({
  standalone: false,
  selector: 'app-product-list',
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.scss']
})
export class ProductListComponent implements OnInit, OnDestroy {
  private productService = inject(ProductService);
  private router = inject(Router);
  private destroy$ = new Subject<void>();
  private reload$ = new BehaviorSubject<void>(undefined);

  data$ = new BehaviorSubject<{ products: Product[]; categories: any[] }>({ products: [], categories: [] });

  ngOnInit(): void {
    // Recarregar quando um produto é atualizado
    this.productService.onProductUpdated()
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        console.log('📢 Produto atualizado, recarregando...');
        this.reload$.next();
      });

    // Combinar reload$ com getAllProducts e getCategories
    this.reload$.pipe(
      switchMap(() => combineLatest([
        this.productService.getAllProducts(),
        this.productService.getCategories()
      ])),
      takeUntil(this.destroy$)
    ).subscribe(([products, allCategories]) => {
      console.log('✅ Produtos carregados:', products.length, products);

      const usedCategoryIds = new Set(products.map(p => p.categoryId).filter(Boolean));
      const categories = allCategories.filter(cat => cat.id && usedCategoryIds.has(cat.id));

      if (products.some(p => !p.categoryId)) {
        categories.push({
          id: 'sem-categoria',
          name: 'Sem Categoria',
          slug: 'sem-categoria',
          icon: '📦',
          order: 999,
          status: 'active'
        });
      }

      this.data$.next({ products, categories });
    });

    // Carregamento inicial
    this.reload$.next();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  getCategoryProducts(products: Product[], categoryId: string): Product[] {
    return products.filter(p => p.categoryId === categoryId || (categoryId === 'sem-categoria' && !p.categoryId));
  }

  edit(id: string): void {
    this.router.navigate(['/admin/produtos/editar', id]);
  }

  toggleStatus(product: Product): void {
    const newStatus = product.status === 'active' ? 'inactive' : 'active';
    this.productService.toggleStatus(product.id!, newStatus);
  }

  toggleOutOfStock(product: Product): void {
    this.productService.updateProduct(product.id!, { outOfStock: !product.outOfStock });
  }

  newProduct(): void {
    this.router.navigate(['/admin/produtos/novo']);
  }

  goBack(): void {
    this.router.navigate(['/admin/home']);
  }

  navigate(path: string): void {
    this.router.navigate([path]);
  }

  deleteProduct(product: Product): void {
    if (confirm(`Tem certeza que deseja deletar "${product.name}"?`)) {
      this.productService.deleteProduct(product.id!);
    }
  }
}
