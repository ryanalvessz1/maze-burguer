import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormControl, Validators } from '@angular/forms';
import { BehaviorSubject, Observable, combineLatest, map, startWith, catchError, of, Subscription, interval, firstValueFrom } from 'rxjs';
import { take } from 'rxjs/operators';
import { Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';

import { ProductService } from '../../../services/product.service';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { OrderService } from '../../../services/order.service';
import { StoreService } from '../../../services/store.service';
import { CepService } from '../../../services/cep.service';
import { ToastService } from '../../../core/services/toast.service';
import { TrackingStateService } from '../../../services/tracking-state.service';

import { Product, Category, Extra } from '../../../models/product.model';
import { CartItem } from '../../../models/cart.model';
import { Order, OrderStatus, ORDER_STATUS_LABELS } from '../../../models/order.model';

export type ModalStep = null | 'product' | 'cart' | 'utensils' | 'address' | 'confirmation' | 'payment' | 'pix-aguardando' | 'tracking' | 'history';

@Component({
  standalone: false,
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit, OnDestroy {
  private productService  = inject(ProductService);
  private cartService     = inject(CartService);
  private authService     = inject(AuthService);
  private orderService    = inject(OrderService);
  private storeService    = inject(StoreService);
  private cepService      = inject(CepService);
  private toastService    = inject(ToastService);
  private trackingStateService = inject(TrackingStateService);
  private fb              = inject(FormBuilder);
  private router          = inject(Router);
  private auth            = inject(Auth);

  readonly MIN_ORDER = 20;

  // ── Observables ──
  categories$!: Observable<Category[]>;
  products$!: Observable<Product[]>;
  filteredProducts$!: Observable<Product[]>;
  cart$       = this.cartService.cart$;
  orders$!: Observable<Order[]>;
  cartCount$  = this.cart$.pipe(map(() => this.cartService.getItemCount()));
  isStoreOpen$!: Observable<boolean>;

  // ── UI state ──
  activeModal: ModalStep = null;
  searchControl = new FormControl('');
  private categoryFilter$ = new BehaviorSubject<string>('');
  get selectedCategoryId() { return this.categoryFilter$.value; }

  cancellingOrder = false;

  // ── Product modal ──
  selectedProduct: Product | null = null;
  productQty = 1;
  productNote = '';
  productNoteMax = 200;
  quickSuggestions = [
    'Sem cebola','Sem tomate','Sem alface','Sem molho',
    'Ponto mal passado','Ponto bem passado','Bacon extra','Queijo extra'
  ];
  selectedOptions: Record<string, any> = {};
  optionsValid = true;
  beverageSelected = false;

  // ── Itens extras unitários ──
  readonly EXTRAS_CATALOG: { id: string; name: string; price: number }[] = [
    { id: 'hamburguer', name: 'Hambúrguer extra',  price: 8 },
    { id: 'cheddar',    name: 'Cheddar extra',     price: 3 },
    { id: 'bacon',      name: 'Bacon extra',       price: 4 },
    { id: 'salada',     name: 'Salada extra',      price: 2 },
    { id: 'coca',       name: 'Coca-Cola extra',   price: 6 },
  ];
  selectedExtras: Record<string, number> = {};

  // ── Extras exclusivos de combo: adicionar na batata ──
  readonly COMBO_EXTRAS: { id: string; name: string; price: number }[] = [
    { id: 'cheddar-bacon-batata', name: 'Cheddar e bacon na batata', price: 4 },
  ];

  // ── Extras exclusivos de porção (ex: Maze Fries) ──
  readonly PORCAO_EXTRAS: { id: string; name: string; price: number }[] = [
    { id: 'coca-extra',    name: 'Adicionar Coca-Cola', price: 6 },
    { id: 'pepsi-extra',   name: 'Adicionar Pepsi',     price: 6 },
    { id: 'guarana-extra', name: 'Adicionar Guaraná',   price: 6 },
    { id: 'cheddar-bacon', name: 'Cheddar e bacon',     price: 4 },
  ];

  // ── Utensils ──
  utensils = { talher: false, guardanapo: true, canudo: false };

  // ── Address ──
  addressForm = this.fb.group({
    cep:          ['', [Validators.required, Validators.minLength(8)]],
    street:       ['', Validators.required],
    number:       ['', Validators.required],
    complement:   [''],
    neighborhood: ['', Validators.required],
    city:         ['', Validators.required],
    state:        ['', Validators.required]
  });
  savedAddress: any = null;
  usingSavedAddress = false;
  cepLoading = false;
  cepError = '';

  // ── Payment ──
  selectedPayment: 'presencial' | 'pix' | 'cartao' | '' = '';
  paymentSubType: 'dinheiro' | 'cartao-entrega' | null = null;
  trocoSolicitado = false;
  trocoValor: number | null = null;
  paymentOptions = [
    { value: 'presencial', icon: '○', label: 'Presencial', sub: 'Na entrega' },
    { value: 'pix',        icon: '◎', label: 'PIX',        sub: 'Instantâneo' },
    { value: 'cartao',     icon: '▷', label: 'Cartão',     sub: 'Crédito' },
  ];

  // ── PIX state ──
  pixQrCodeBase64 = '';
  pixCopiaCola = '';
  pixLoading = false;
  pixPago = false;
  pixCopiado = false;
  private pixPaymentSub?: Subscription;

  // ── Cartão (formulário fake) ──
  cardNumber = '';
  cardName = '';
  cardExpiry = '';
  cardCvv = '';
  cardProcessing = false;

  // ── Order & Tracking ──
  currentOrderId = '';
  currentOrder: Order | null = null;
  trackingCode = '';
  orderCreating = false;
  private trackingSub?: Subscription;
  private trackRequestSub?: Subscription;
  private timerSub?: Subscription;
  elapsedTime = '00:00';
  private elapsedSeconds = 0;
  statusLabels = ORDER_STATUS_LABELS;

  trackingStates: Record<string, { icon: string; msg: string; est: string; color: string }> = {
    pending:    { icon: '○', msg: 'Pedido recebido! Aguardando confirmação da loja...', est: '25 min', color: '#f59e0b' },
    preparing:  { icon: '◎', msg: 'Nossos chefs estão preparando seu pedido com todo carinho.', est: '15 min', color: '#3b82f6' },
    ready:      { icon: '✓', msg: 'Pedido pronto! Aguardando entregador.', est: '10 min', color: '#22c55e' },
    delivering: { icon: '▶', msg: 'Pedido saiu para entrega! O entregador está a caminho.', est: '10 min', color: '#a855f7' },
    delivered:  { icon: '★', msg: 'Pedido entregue com sucesso! Bom apetite!', est: '—', color: '#22c55e' },
    cancelled:  { icon: '✕', msg: 'Pedido cancelado.', est: '—', color: '#ef4444' },
  };

  ngOnInit(): void {
    this.categories$   = this.productService.getCategories().pipe(catchError(() => of([])));
    this.products$     = this.productService.getProducts().pipe(catchError(() => of([])));
    this.isStoreOpen$  = this.storeService.isOpen();

    this.filteredProducts$ = combineLatest([
      this.products$,
      this.searchControl.valueChanges.pipe(startWith('')),
      this.categoryFilter$
    ]).pipe(
      map(([products, search, categoryId]) => {
        let f = products;
        if (categoryId)
          f = f.filter(p => p.categoryId === categoryId);
        if (search?.trim()) {
          const t = search.toLowerCase();
          f = f.filter(p => p.name.toLowerCase().includes(t) || p.description.toLowerCase().includes(t));
        }
        return f;
      })
    );

    const saved = localStorage.getItem('maze_address');
    if (saved) { this.savedAddress = JSON.parse(saved); this.usingSavedAddress = true; }

    this.auth.authStateReady().then(() => {
      const uid = this.auth.currentUser?.uid;
      if (uid) this.orders$ = this.orderService.getUserOrders(uid);
    });

    // Open tracking modal when requested from profile drawer
    this.trackRequestSub = this.trackingStateService.trackRequest$.subscribe(orderId => {
      this.currentOrderId = orderId;
      this.currentOrder   = null;
      this.trackingCode   = '';
      this.activeModal    = 'tracking';
      this.startTracking();
      this.startTimer();
      this.trackingStateService.consumeRequest();
    });
  }

  ngOnDestroy(): void {
    this.trackingSub?.unsubscribe();
    this.trackRequestSub?.unsubscribe();
    this.timerSub?.unsubscribe();
    this.pixPaymentSub?.unsubscribe();
  }

  // ── Category filter ──
  filterCategory(id: string): void {
    this.categoryFilter$.next(this.categoryFilter$.value === id ? '' : id);
  }

  // ── Product modal ──
  openProduct(product: Product): void {
    this.selectedProduct = product;
    this.productQty  = 1;
    this.productNote = '';
    this.selectedOptions = {};
    this.beverageSelected = false;
    this.selectedExtras = {};
    this.validarOpcoes();
    this.activeModal = 'product';
  }

  // ── Extras unitários ──
  extraQty(id: string): number {
    return this.selectedExtras[id] || 0;
  }

  incExtra(id: string): void {
    this.selectedExtras[id] = (this.selectedExtras[id] || 0) + 1;
  }

  decExtra(id: string): void {
    if (!this.selectedExtras[id]) return;
    this.selectedExtras[id]--;
    if (this.selectedExtras[id] <= 0) delete this.selectedExtras[id];
  }

  getExtrasTotal(): number {
    return this.extrasCatalogForModal.reduce(
      (sum, e) => sum + (this.selectedExtras[e.id] || 0) * e.price, 0
    );
  }

  // ── Bebida: identifica refrigerantes/sucos/águas para simplificar os extras ──
  isBebida(): boolean {
    const nome = (this.selectedProduct?.name || '').toLowerCase();
    const cat = (this.selectedProduct?.categoryName ||
                 this.selectedProduct?.categoryId || '').toLowerCase();
    return nome.includes('refrigerante') ||
           nome.includes('coca') ||
           nome.includes('pepsi') ||
           nome.includes('guarana') ||
           nome.includes('guaraná') ||
           nome.includes('água') ||
           nome.includes('agua') ||
           nome.includes('suco') ||
           nome.includes('bebida') ||
           cat.includes('bebida');
  }

  // ── Combo: identifica produtos do tipo combo para liberar extras de batata ──
  isCombo(): boolean {
    const nome = (this.selectedProduct?.name || '').toLowerCase();
    const cat = (this.selectedProduct?.categoryName ||
                 this.selectedProduct?.categoryId || '').toLowerCase();
    return nome.includes('combo') || cat.includes('combo');
  }

  // ── Porção (ex: Maze Fries): identifica porções/batatas avulsas, fora de combo ──
  isPorcao(): boolean {
    if (this.isBebida() || this.isCombo()) return false;
    const nome = (this.selectedProduct?.name || '').toLowerCase();
    const cat = (this.selectedProduct?.categoryName ||
                 this.selectedProduct?.categoryId || '').toLowerCase();
    return nome.includes('porção') ||
           nome.includes('porcao') ||
           nome.includes('fries') ||
           nome.includes('batata') ||
           cat.includes('porcao') ||
           cat.includes('porção');
  }

  // ── Catálogo de extras exibido no modal: bebida só pode pedir mais da mesma bebida ──
  get extrasCatalogForModal(): { id: string; name: string; price: number }[] {
    if (this.isBebida() && this.selectedProduct) {
      return [{
        id: 'self-bebida',
        name: `${this.selectedProduct.name} extra`,
        price: this.selectedProduct.price
      }];
    }
    if (this.isPorcao()) {
      return this.PORCAO_EXTRAS;
    }
    if (this.isCombo()) {
      return [...this.EXTRAS_CATALOG, ...this.COMBO_EXTRAS];
    }
    return this.EXTRAS_CATALOG;
  }

  selecionarOpcao(groupId: string, option: any): void {
    this.selectedOptions[groupId] = option;
    if (groupId === 'bebida') {
      this.beverageSelected = true;
    }
    this.validarOpcoes();
  }

  validarOpcoes(): void {
    if (!this.selectedProduct?.optionGroups?.length) {
      this.optionsValid = true;
      return;
    }
    this.optionsValid = this.selectedProduct.optionGroups
      .filter(g => g.required)
      .every(g => this.selectedOptions[g.id]);
  }

  isSelected(groupId: string, value: string): boolean {
    return this.selectedOptions[groupId]?.value === value;
  }

  getTotalComOpcoes(): number {
    if (!this.selectedProduct) return 0;
    let extra = 0;
    Object.values(this.selectedOptions).forEach((opt: any) => {
      extra += opt.extraPrice || 0;
    });
    return (this.selectedProduct.price + extra) * this.productQty + this.getExtrasTotal();
  }

  isBebidaOuPorcao(): boolean {
    const nome = (this.selectedProduct?.name || '').toLowerCase();
    const cat = (this.selectedProduct?.categoryName ||
                 this.selectedProduct?.categoryId || '').toLowerCase();
    return nome.includes('porção') ||
           nome.includes('porcao') ||
           nome.includes('fries') ||
           nome.includes('batata') ||
           nome.includes('refrigerante') ||
           nome.includes('coca') ||
           nome.includes('pepsi') ||
           nome.includes('guarana') ||
           nome.includes('água') ||
           nome.includes('agua') ||
           nome.includes('suco') ||
           nome.includes('bebida') ||
           cat.includes('bebida') ||
           cat.includes('porcao') ||
           cat.includes('porção');
  }

  addSuggestion(s: string): void {
    const sep = this.productNote.trim() ? ', ' : '';
    if ((this.productNote + sep + s).length <= this.productNoteMax)
      this.productNote += sep + s;
  }

  addToCart(): void {
    if (!this.selectedProduct || !this.optionsValid) return;
    const extras: Extra[] = this.extrasCatalogForModal
      .filter(e => this.selectedExtras[e.id] > 0)
      .map(e => ({ id: e.id, name: e.name, price: e.price, required: false, quantity: this.selectedExtras[e.id] }));
    const item: CartItem = {
      productId: this.selectedProduct.id!,
      name:      this.selectedProduct.name,
      price:     this.selectedProduct.price,
      imageUrl:  this.selectedProduct.imageUrl,
      quantity:  this.productQty,
      extras,
      note:      this.productNote,
      subtotal:  this.getTotalComOpcoes(),
      selectedOptions: this.selectedOptions
    };
    this.cartService.addItem(item);
    this.toastService.success(`${this.selectedProduct.name} adicionado!`);
    this.activeModal = 'cart';
  }

  // ── Cart ──
  updateQty(productId: string, qty: number): void {
    if (qty < 1) this.cartService.removeItem(productId);
    else this.cartService.updateQuantity(productId, qty);
  }
  removeItem(productId: string): void { this.cartService.removeItem(productId); }

  // ── CEP ──
  onCepInput(value: string): void {
    const clean = value.replace(/\D/g, '');
    if (clean.length !== 8) return;
    this.cepLoading = true;
    this.cepError   = '';
    this.cepService.buscarCep(clean).subscribe({
      next: d => {
        this.addressForm.patchValue({ street: d.logradouro, neighborhood: d.bairro, city: d.localidade, state: d.uf });
        this.cepLoading = false;
      },
      error: () => { this.cepError = 'CEP não encontrado'; this.cepLoading = false; }
    });
  }

  confirmAddress(): void {
    if (!this.usingSavedAddress && this.addressForm.invalid) {
      this.addressForm.markAllAsTouched(); return;
    }
    const addr = this.usingSavedAddress ? this.savedAddress : this.addressForm.value;
    localStorage.setItem('maze_address', JSON.stringify(addr));
    this.savedAddress = addr;
    this.activeModal = 'confirmation';
  }

  // ── Modal transitions ──
  goToUtensils(): void { this.activeModal = 'utensils'; }
  goToAddress(): void { this.activeModal = 'address'; }
  goToConfirmation(): void { this.activeModal = 'confirmation'; }

  goToPayment(): void {
    this.activeModal = 'payment';
  }

  backToConfirmation(): void {
    this.activeModal = 'confirmation';
  }

  // ── Payment method selection ──
  selectPaymentMethod(method: 'presencial' | 'pix' | 'cartao'): void {
    if (this.selectedPayment === method) return;
    this.selectedPayment = method;
    this.paymentSubType = null;
  }

  // ── Cartão (formulário fake — não processa pagamento de verdade) ──
  formatCardNumber(event: Event): void {
    const input = event.target as HTMLInputElement;
    let v = input.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
    this.cardNumber = v;
    input.value = v;
  }

  formatCardExpiry(event: Event): void {
    const input = event.target as HTMLInputElement;
    let v = input.value.replace(/\D/g, '').slice(0, 4);
    if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2);
    this.cardExpiry = v;
    input.value = v;
  }

  get cardFormValid(): boolean {
    return this.cardNumber.replace(/\s/g, '').length >= 16
      && this.cardName.trim().length >= 3
      && this.cardExpiry.length === 5
      && this.cardCvv.length >= 3;
  }

  async confirmFakeCardPayment(): Promise<void> {
    if (!this.cardFormValid) {
      this.toastService.error('Preencha todos os dados do cartão.');
      return;
    }
    const u = this.auth.currentUser;
    if (!u) { this.router.navigate(['/auth/login']); return; }

    this.cardProcessing = true;
    try {
      const [cart, userData] = await Promise.all([
        firstValueFrom(this.cart$),
        firstValueFrom(this.authService.getUserData(u.uid))
      ]);

      const addr = this.savedAddress || {};
      const deliveryCode = String(Math.floor(1000 + Math.random() * 9000));
      const last4 = this.cardNumber.replace(/\s/g, '').slice(-4);

      const order: Order = {
        userId:        u.uid,
        userName:      userData?.name || '',
        status:        'pending',
        items:         cart.items.map(i => ({ productId: i.productId, name: i.name, price: i.price, imageUrl: i.imageUrl, quantity: i.quantity, extras: i.extras || [], note: i.note, subtotal: i.subtotal })),
        address:       { ...addr, userId: u.uid, isDefault: false },
        subtotal:      cart.subtotal,
        deliveryFee:   cart.deliveryFee,
        total:         cart.total,
        paymentMethod: 'credit',
        paymentStatus: 'paid',
        deliveryCode,
        extras:        this.utensils,
        mpPaymentId:   `CARD-${last4}-${Date.now()}`,
      };

      const ref = await this.orderService.createOrder(order);
      this.cartService.clearCart();
      this.cardProcessing = false;
      this.activeModal = null;
      this.selectedProduct = null;
      this.toastService.success('Pagamento aprovado! Pedido criado.');
      this.router.navigate(['/acompanhar', ref.id]);
    } catch {
      this.cardProcessing = false;
      this.toastService.error('Erro ao processar pagamento. Tente novamente.');
    }
  }

  // ── Order creation (PIX + Presencial) ──
  async confirmOrder(): Promise<void> {
    if (!this.selectedPayment) return;
    if (this.selectedPayment === 'cartao') {
      await this.confirmFakeCardPayment();
      return;
    }
    const u = this.auth.currentUser;
    if (!u) { this.router.navigate(['/auth/login']); return; }
    this.orderCreating = true;

    try {
      const [cart, userData] = await Promise.all([
        firstValueFrom(this.cart$),
        firstValueFrom(this.authService.getUserData(u.uid))
      ]);

      const addr = this.savedAddress || {};
      const methodMap: Record<string, any> = { presencial: 'cash', pix: 'pix', cartao: 'credit' };
      const deliveryCode = String(Math.floor(1000 + Math.random() * 9000));

      const order: Order = {
        userId:        u.uid,
        userName:      userData?.name || '',
        status:        'pending',
        items:         cart.items.map(i => ({ productId: i.productId, name: i.name, price: i.price, imageUrl: i.imageUrl, quantity: i.quantity, extras: i.extras || [], note: i.note, subtotal: i.subtotal })),
        address:       { ...addr, userId: u.uid, isDefault: false },
        subtotal:      cart.subtotal,
        deliveryFee:   cart.deliveryFee,
        total:         cart.total,
        paymentMethod: methodMap[this.selectedPayment],
        paymentStatus: 'pending',
        deliveryCode,
        extras:        this.utensils
      };

      const ref = await this.orderService.createOrder(order);
      this.cartService.clearCart();
      this.orderCreating = false;

      if (this.selectedPayment === 'pix') {
        // Show PIX waiting modal, then generate QR via Cloud Function
        this.currentOrderId = ref.id;
        this.trackingCode   = deliveryCode;
        this.pixQrCodeBase64 = '';
        this.pixCopiaCola   = '';
        this.pixPago        = false;
        this.pixLoading     = true;
        this.activeModal    = 'pix-aguardando';

        // PIX fake/imaginário: gera apenas um código e QR ilustrativos, não processa pagamento real
        setTimeout(() => {
          try {
            const fakeCode = this.generateFakePixCode(ref.id, cart.total);
            this.pixCopiaCola   = fakeCode;
            this.pixQrCodeBase64 = this.generateFakeQrSvg(fakeCode);
          } catch (err) {
            console.error('[PIX] ❌ Erro ao gerar QR code fake:', err);
            this.pixCopiaCola = this.pixCopiaCola || 'PIX0000000000000000000000000000FAKE';
          } finally {
            this.pixLoading = false;
          }
        }, 800);
      } else {
        // Presencial: navigate to tracking page
        this.activeModal     = null;
        this.selectedProduct = null;
        this.toastService.success('Pedido criado com sucesso!');
        this.router.navigate(['/acompanhar', ref.id]);
      }
    } catch (err) {
      this.orderCreating = false;
      this.toastService.error('Erro ao criar pedido. Tente novamente.');
    }
  }

  // ── PIX fake: gera um código "copia e cola" ilustrativo (não é um PIX real) ──
  private generateFakePixCode(orderId: string, total: number): string {
    const amount = total.toFixed(2).replace('.', '');
    const rand = Math.random().toString(36).slice(2, 10).toUpperCase();
    return `00020126360014BR.GOV.BCB.PIX0114MAZEBURGER${orderId.slice(0, 8).toUpperCase()}5204000053039865406${amount}5802BR5913MAZE BURGUER6009SAO PAULO62070503${rand}6304FAKE`;
  }

  // ── PIX fake: gera um QR ilustrativo localmente (SVG), sem depender de serviço externo ──
  private generateFakeQrSvg(text: string): string {
    const size = 25;
    const cell = 8;
    const px = size * cell;
    let seed = 0;
    for (let i = 0; i < text.length; i++) seed = (seed * 31 + text.charCodeAt(i)) >>> 0;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const isFinder = (x: number, y: number) => {
      const corners = [[0, 0], [size - 7, 0], [0, size - 7]];
      return corners.some(([cx, cy]) =>
        x >= cx && x < cx + 7 && y >= cy && y < cy + 7 &&
        (x === cx || x === cx + 6 || y === cy || y === cy + 6 ||
         (x >= cx + 2 && x <= cx + 4 && y >= cy + 2 && y <= cy + 4))
      );
    };

    let rects = '';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dark = isFinder(x, y) || rand() > 0.5;
        if (dark) {
          rects += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="#000"/>`;
        }
      }
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${px} ${px}"><rect width="${px}" height="${px}" fill="#fff"/>${rects}</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  // ── PIX fake: usuário confirma manualmente (simulação, sem gateway real) ──
  confirmFakePixPayment(): void {
    if (!this.currentOrderId || this.pixPago) return;
    this.pixPago = true;
    this.orderService.updatePaymentStatus(this.currentOrderId, 'paid').catch(() => {});
    this.toastService.success('Pagamento PIX confirmado!');
    const orderId = this.currentOrderId;
    this.activeModal = null;
    this.selectedProduct = null;
    this.router.navigate(['/acompanhar', orderId]);
  }

  // ── PIX copy ──
  copyPixCode(): void {
    if (!this.pixCopiaCola) return;
    navigator.clipboard.writeText(this.pixCopiaCola).then(() => {
      this.pixCopiado = true;
      this.toastService.success('Código PIX copiado!');
      setTimeout(() => { this.pixCopiado = false; }, 2500);
    });
  }

  openOrderTracking(order: Order): void {
    if (!order.id) return;
    this.currentOrderId = order.id;
    this.trackingCode = order.deliveryCode || '';
    this.currentOrder = order;
    this.activeModal = 'tracking';
    this.startTracking();
    this.startTimer();
  }

  private startTracking(): void {
    this.currentOrder$ = this.orderService.getOrder(this.currentOrderId);
    this.trackingSub = this.currentOrder$.subscribe(o => {
      this.currentOrder = o;
      if (o?.deliveryCode && !this.trackingCode) {
        this.trackingCode = o.deliveryCode;
      }
    });
  }

  currentOrder$!: Observable<Order>;

  private startTimer(): void {
    this.elapsedSeconds = 0;
    this.timerSub?.unsubscribe();
    this.timerSub = interval(1000).subscribe(() => {
      this.elapsedSeconds++;
      const m = Math.floor(this.elapsedSeconds / 60).toString().padStart(2,'0');
      const s = (this.elapsedSeconds % 60).toString().padStart(2,'0');
      this.elapsedTime = `${m}:${s}`;
    });
  }

  // ── Cancel order ──
  async cancelCurrentOrder(): Promise<void> {
    if (!this.currentOrderId || this.cancellingOrder) return;
    this.cancellingOrder = true;
    try {
      await this.orderService.cancelOrder(this.currentOrderId);
      this.toastService.info('Pedido cancelado.');
      this.trackingSub?.unsubscribe();
      this.timerSub?.unsubscribe();
      this.activeModal = null;
    } catch {
      this.toastService.error('Não foi possível cancelar o pedido.');
    }
    this.cancellingOrder = false;
  }

  // ── History ──
  openHistory(): void { this.activeModal = 'history'; }

  repeatOrder(order: Order): void {
    this.cartService.clearCart();
    order.items.forEach(i => this.cartService.addItem({
      productId: i.productId, name: i.name, price: i.price,
      imageUrl: i.imageUrl, quantity: i.quantity, extras: i.extras || [], note: i.note, subtotal: i.subtotal
    }));
    this.toastService.success('Itens adicionados ao carrinho!');
    this.activeModal = 'cart';
  }

  isTrocoValido(): boolean {
    if (this.selectedPayment !== 'presencial' || !this.trocoSolicitado) return true;
    let isValid = true;
    this.cart$.pipe(take(1)).subscribe(cart => {
      isValid = !this.trocoValor || this.trocoValor >= cart.total;
    });
    return isValid;
  }

  closeModal(): void {
    this.activeModal  = null;
    this.selectedProduct = null;
    this.trackingSub?.unsubscribe();
    this.timerSub?.unsubscribe();
    this.pixPaymentSub?.unsubscribe();
  }

  goBack(): void { this.router.navigate(['/']); }

  logout(): void { this.authService.logout(); }

  get af() { return this.addressForm.controls; }
}
