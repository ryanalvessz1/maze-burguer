import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ProductService } from '../../../../services/product.service';
import { OrderService } from '../../../../services/order.service';
import { ToastService } from '../../../../core/services/toast.service';

@Component({
  standalone: false,
  selector: 'app-order-form',
  templateUrl: './order-form.component.html',
  styleUrls: ['./order-form.component.scss']
})
export class OrderFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private productService = inject(ProductService);
  private orderService = inject(OrderService);
  private toastService = inject(ToastService);

  form!: FormGroup;
  products: any[] = [];
  selectedItems: any[] = [];
  loading = false;

  ngOnInit(): void {
    this.form = this.fb.group({
      customerName: ['', [Validators.required, Validators.minLength(3)]],
      deliveryType: ['delivery', Validators.required],
      productId: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]]
    });

    this.loadProducts();
  }

  loadProducts(): void {
    this.productService.getAllProducts().subscribe(products => {
      this.products = products.filter(p => p.status === 'active');
    });
  }

  addItem(): void {
    if (!this.form.get('productId')?.value) {
      this.toastService.error('Selecione um produto');
      return;
    }

    const productId = this.form.get('productId')?.value;
    const quantity = this.form.get('quantity')?.value || 1;
    const product = this.products.find(p => p.id === productId);

    if (!product) return;

    const existingItem = this.selectedItems.find(i => i.id === productId);
    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      this.selectedItems.push({
        id: productId,
        name: product.name,
        price: product.price,
        quantity
      });
    }

    this.form.patchValue({ productId: '', quantity: 1 });
  }

  removeItem(productId: string): void {
    this.selectedItems = this.selectedItems.filter(i => i.id !== productId);
  }

  getTotalPrice(): number {
    return this.selectedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }

  async submitOrder(): Promise<void> {
    if (!this.form.valid || this.selectedItems.length === 0) {
      this.toastService.error('Preencha todos os campos e adicione itens');
      return;
    }

    this.loading = true;
    try {
      const subtotal = this.getTotalPrice();
      const deliveryFee = this.form.get('deliveryType')?.value === 'delivery' ? 10 : 0;
      const userId = 'admin-' + Date.now();

      const orderData = {
        userId: userId,
        userName: this.form.get('customerName')?.value,
        status: 'pending' as const,
        items: this.selectedItems.map(item => ({
          productId: item.id,
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          imageUrl: '',
          extras: [],
          subtotal: item.price * item.quantity
        })),
        address: {
          userId: userId,
          cep: '00000-000',
          street: 'Não informado',
          number: '',
          neighborhood: '',
          city: '',
          state: '',
          isDefault: false
        },
        subtotal: subtotal,
        deliveryFee: deliveryFee,
        total: subtotal + deliveryFee,
        paymentMethod: 'cash' as const,
        paymentStatus: 'pending' as const
      };

      await this.orderService.createOrder(orderData);
      this.toastService.success('Pedido criado com sucesso!');
      this.router.navigate(['/admin/pedidos']);
    } catch (error) {
      this.toastService.error('Erro ao criar pedido');
      console.error(error);
    } finally {
      this.loading = false;
    }
  }

  goBack(): void {
    this.router.navigate(['/admin/pedidos']);
  }
}
