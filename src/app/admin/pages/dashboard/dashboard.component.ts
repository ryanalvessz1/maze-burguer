import { Component, DestroyRef, inject, OnInit, ViewChild, ElementRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { ProductService } from '../../../services/product.service';
import { OrderService } from '../../../services/order.service';
import { AuthService } from '../../../core/services/auth.service';
import { SeedService } from '../../../services/seed.service';
import { ToastService } from '../../../core/services/toast.service';
import { Order, ORDER_STATUS_LABELS } from '../../../models/order.model';
import Chart from 'chart.js/auto';

export interface TopProduct {
  name: string;
  count: number;
  pct: number;
}

export interface PeakHour {
  hour: number;
  label: string;
  count: number;
  pct: number;
}

export type DashboardTab = 'visao-geral' | 'transacoes' | 'cozinha' | 'pedidos' | 'cardapio';

@Component({
  standalone: false,
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  @ViewChild('categoryPieChart') categoryPieChart!: ElementRef;
  @ViewChild('topProductsChart') topProductsChart!: ElementRef;
  @ViewChild('peakHoursChart') peakHoursChartRef!: ElementRef;
  @ViewChild('statusChart') statusChartRef!: ElementRef;

  // ── Paleta de laranjas usada em todos os gráficos multi-série ──
  readonly ORANGE_PALETTE = ['#FF6B00','#FF8C00','#FFA500','#FFD700','#CC5500','#FF4500','#E07000','#FFB347','#D2691E','#FF7F50'];

  private productService = inject(ProductService);
  private orderService   = inject(OrderService);
  private authService    = inject(AuthService);
  private seedService    = inject(SeedService);
  private toastService   = inject(ToastService);
  private router         = inject(Router);
  private destroyRef     = inject(DestroyRef);

  readonly statusLabels = ORDER_STATUS_LABELS;

  seeding = false;

  // ── Abas ──
  activeTab: 'visao-geral' | 'transacoes' = 'visao-geral';
  tabs = [
    { id: 'visao-geral', label: 'Visão Geral' },
    { id: 'transacoes', label: 'Transações' },
    { id: 'cozinha', label: 'Cozinha' },
    { id: 'pedidos', label: 'Pedidos' },
    { id: 'cardapio', label: 'Cardápio' }
  ];

  // ── Período ──
  periodo: 'hoje' | 'semana' | 'mes' = 'mes';

  // ── Gráficos ──
  chartInstances: { categoryChart?: any; topProductsChart?: any; peakHoursChart?: any; statusChart?: any } = {};

  // ── KPIs totais ──
  totalOrders    = 0;
  activeOrders   = 0;
  finishedOrders = 0;
  totalRevenue   = 0;
  activeProducts = 0;
  cancelledOrders = 0;
  avgTicket      = 0;
  totalProductsSold = 0;

  // ── KPIs hoje ──
  todayOrders  = 0;
  todayRevenue = 0;
  todayAvgTicket = 0;

  // ── Últimos pedidos ──
  recentOrders: Order[] = [];
  allOrders: Order[] = [];

  // ── Produtos ──
  allProducts: any[] = [];

  // ── Top produtos ──
  topProducts: TopProduct[] = [];

  // ── Horário de pico ──
  peakHours: PeakHour[] = [];

  // ── Distribuição de status ──
  statusDist: { label: string; count: number; color: string }[] = [];

  ngOnInit(): void {
    console.log('[DASHBOARD] Inicializando - inscrevendo em getAllOrders');
    this.orderService.getAllOrders()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(orders => {
        console.log('[DASHBOARD] Recebeu', orders.length, 'pedidos');
        this.allOrders = orders;
        this.calcularKPIs(orders);
        this.atualizarGraficos(orders);
      });

    this.productService.getAllProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(products => {
        console.log('[DASHBOARD] Recebeu', products.length, 'produtos');
        this.allProducts = products;
        this.activeProducts = products.filter(p => p.status === 'active').length;
      });
  }

  setActiveTab(tab: 'visao-geral' | 'transacoes'): void {
    this.activeTab = tab;
  }

  changePeriodo(p: 'hoje' | 'semana' | 'mes'): void {
    this.periodo = p;
    this.calcularKPIs(this.allOrders);
    this.atualizarGraficos(this.allOrders);
  }

  private filtrarPorPeriodo(orders: Order[]): Order[] {
    const agora = new Date();
    return orders.filter(o => {
      if (!o.createdAt) return false;
      const d = o.createdAt.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
      if (this.periodo === 'hoje') return d.toDateString() === agora.toDateString();
      if (this.periodo === 'semana') {
        return (agora.getTime() - d.getTime()) <= 7 * 24 * 60 * 60 * 1000;
      }
      return d.getMonth() === agora.getMonth() && d.getFullYear() === agora.getFullYear();
    });
  }

  private calcularKPIs(orders: Order[]): void {
    const filtrados = this.filtrarPorPeriodo(orders);
    const validos = filtrados.filter(o => o.status !== 'cancelled');

    this.totalOrders = validos.length;
    this.totalRevenue = validos.reduce((s, o) => s + (o.total || 0), 0);
    this.avgTicket = validos.length > 0 ? this.totalRevenue / validos.length : 0;
    this.totalProductsSold = validos.reduce((s, o) =>
      s + (o.items?.reduce((si: number, i: any) => si + (i.quantity || 1), 0) || 0), 0);

    const today = new Date().toDateString();
    const todayOrders = filtrados.filter(o => {
      const d = o.createdAt.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
      return d.toDateString() === today;
    });
    this.todayOrders = todayOrders.length;
    this.todayRevenue = todayOrders.reduce((s, o) => s + (o.total || 0), 0);
    this.todayAvgTicket = todayOrders.length > 0 ? this.todayRevenue / todayOrders.length : 0;

    this.recentOrders = filtrados.slice(0, 6);
    this.calcTopProducts(filtrados);
    this.calcPeakHours(filtrados);
    this.calcStatusDist(filtrados);
  }

  private atualizarGraficos(orders: Order[]): void {
    setTimeout(() => {
      const validos = this.filtrarPorPeriodo(orders).filter(o => o.status !== 'cancelled');

      // Gráfico de rosca — receita por nome de produto (pedidos separados por nome)
      const byProduto: Record<string, number> = {};
      validos.forEach(o => {
        o.items?.forEach((item: any) => {
          const nome = item.name || 'Outros';
          byProduto[nome] = (byProduto[nome] || 0) + ((item.price || 0) * (item.quantity || 1));
        });
      });
      const produtosOrdenados = Object.entries(byProduto).sort((a, b) => b[1] - a[1]);
      if (this.categoryPieChart?.nativeElement) {
        this.createCategoryPieChartWithData(
          produtosOrdenados.map(p => p[0]),
          produtosOrdenados.map(p => p[1])
        );
      }

      // Gráfico de barras — top produtos vendidos (quantidade)
      if (this.topProductsChart?.nativeElement) {
        this.createTopProductsChartWithData(
          this.topProducts.map(p => p.name),
          this.topProducts.map(p => p.count)
        );
      }

      // Gráfico de barras — pedidos por horário
      if (this.peakHoursChartRef?.nativeElement) {
        this.createPeakHoursChartWithData(
          this.peakHours.map(p => p.label),
          this.peakHours.map(p => p.count)
        );
      }

      // Gráfico de rosca — status dos pedidos
      if (this.statusChartRef?.nativeElement) {
        this.createStatusChartWithData(this.statusDist);
      }
    }, 100);
  }

  private createCategoryPieChartWithData(labels: string[], data: number[]): void {
    if (!this.categoryPieChart?.nativeElement) return;
    if (this.chartInstances.categoryChart) {
      this.chartInstances.categoryChart.destroy();
    }
    const ctx = this.categoryPieChart.nativeElement.getContext('2d');
    this.chartInstances.categoryChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: labels.map((_, i) => this.ORANGE_PALETTE[i % this.ORANGE_PALETTE.length]),
          borderColor: '#000',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: '#aaa' } }
        }
      }
    } as any);
  }

  private createTopProductsChartWithData(labels: string[], data: number[]): void {
    if (!this.topProductsChart?.nativeElement) return;
    if (this.chartInstances.topProductsChart) {
      this.chartInstances.topProductsChart.destroy();
    }
    const ctx = this.topProductsChart.nativeElement.getContext('2d');
    this.chartInstances.topProductsChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Unidades vendidas',
          data,
          backgroundColor: labels.map((_, i) => this.ORANGE_PALETTE[i % this.ORANGE_PALETTE.length]),
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { beginAtZero: true, ticks: { color: '#aaa' }, grid: { color: 'rgba(255,255,255,0.1)' } },
          y: { ticks: { color: '#aaa' }, grid: { color: 'rgba(255,255,255,0.1)' } }
        }
      }
    } as any);
  }

  private createPeakHoursChartWithData(labels: string[], data: number[]): void {
    if (!this.peakHoursChartRef?.nativeElement) return;
    if (this.chartInstances.peakHoursChart) {
      this.chartInstances.peakHoursChart.destroy();
    }
    const ctx = this.peakHoursChartRef.nativeElement.getContext('2d');
    this.chartInstances.peakHoursChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Pedidos',
          data,
          backgroundColor: '#FF6B00',
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: { beginAtZero: true, ticks: { color: '#aaa' }, grid: { color: 'rgba(255,255,255,0.1)' } },
          x: { ticks: { color: '#aaa' }, grid: { color: 'rgba(255,255,255,0.1)' } }
        }
      }
    } as any);
  }

  private createStatusChartWithData(dist: { label: string; count: number; color: string }[]): void {
    if (!this.statusChartRef?.nativeElement) return;
    if (this.chartInstances.statusChart) {
      this.chartInstances.statusChart.destroy();
    }
    const ctx = this.statusChartRef.nativeElement.getContext('2d');
    this.chartInstances.statusChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: dist.map(d => d.label),
        datasets: [{
          data: dist.map(d => d.count),
          backgroundColor: dist.map(d => d.color),
          borderColor: '#000',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: '#aaa' } }
        }
      }
    } as any);
  }

  goBack(): void {
    this.router.navigate(['/admin/home']);
  }

  private processOrders(orders: Order[]): void {
    const filtrados = this.filtrarPorPeriodo(orders);
    const validos = filtrados.filter(o => o.status !== 'cancelled');

    // KPIs do período
    this.totalOrders    = filtrados.length;
    this.activeOrders   = filtrados.filter(o => ['pending','preparing','ready','delivering'].includes(o.status)).length;
    this.finishedOrders = filtrados.filter(o => o.status === 'delivered').length;
    this.cancelledOrders = filtrados.filter(o => o.status === 'cancelled').length;
    this.totalRevenue   = validos.reduce((s, o) => s + (o.total || 0), 0);

    // Cálculos adicionais
    this.todayOrders  = validos.length;
    this.todayRevenue = this.totalRevenue;
    this.todayAvgTicket = validos.length > 0 ? this.totalRevenue / validos.length : 0;

    // Últimos 6 pedidos do período
    this.recentOrders = filtrados.slice(0, 6);

    // Top produtos do período
    this.calcTopProducts(filtrados);

    // Horário de pico do período
    this.calcPeakHours(filtrados);

    // Distribuição de status do período
    this.calcStatusDist(filtrados);
  }

  private calcTopProducts(orders: Order[]): void {
    const freq: Record<string, number> = {};
    orders
      .filter(o => o.status !== 'cancelled')
      .forEach(o => o.items?.forEach(i => {
        freq[i.name] = (freq[i.name] ?? 0) + i.quantity;
      }));

    const sorted = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const max = sorted[0]?.[1] ?? 1;
    this.topProducts = sorted.map(([name, count]) => ({
      name, count, pct: Math.round((count / max) * 100)
    }));
  }

  private calcPeakHours(orders: Order[]): void {
    const byHour: Record<number, number> = {};
    orders.forEach(o => {
      if (!o.createdAt) return;
      const d = o.createdAt.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
      const h = d.getHours();
      byHour[h] = (byHour[h] ?? 0) + 1;
    });

    // Mostrar as 24h do dia, para não esconder pedidos feitos fora do horário comercial
    const max = Math.max(1, ...Object.values(byHour));
    this.peakHours = Array.from({ length: 24 }, (_, h) => h).map(h => ({
      hour:  h,
      label: `${h}h`,
      count: byHour[h] ?? 0,
      pct:   Math.round(((byHour[h] ?? 0) / max) * 100)
    }));
  }

  private calcStatusDist(orders: Order[]): void {
    const active   = orders.filter(o => ['pending','preparing','ready','delivering'].includes(o.status)).length;
    const done     = orders.filter(o => o.status === 'delivered').length;
    const cancelled= orders.filter(o => o.status === 'cancelled').length;
    this.statusDist = [
      { label: 'Ativos',     count: active,   color: '#FF6B00' },
      { label: 'Entregues',  count: done,     color: '#22c55e' },
      { label: 'Cancelados', count: cancelled, color: '#ef4444' },
    ];
  }

  navigate(path: string): void { this.router.navigate([path]); }

  getOrderDate(order: any): Date {
    return order.createdAt?.toDate
      ? order.createdAt.toDate()
      : new Date(order.createdAt || 0);
  }

  async popularBanco(): Promise<void> {
    this.seeding = true;
    await this.seedService.seedAll();
    this.seeding = false;
    this.toastService.success('Banco populado com sucesso! 16 produtos adicionados.');
  }
}
