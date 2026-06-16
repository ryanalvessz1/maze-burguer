import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Observable, switchMap, of } from 'rxjs';
import { StoreService } from '../../../services/store.service';
import { OrderService } from '../../../services/order.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  standalone: false,
  selector: 'app-cash-register',
  templateUrl: './cash-register.component.html',
  styleUrls: ['./cash-register.component.scss']
})
export class CashRegisterComponent implements OnInit {
  private storeService = inject(StoreService);
  private orderService = inject(OrderService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  caixaAberto = false;
  horarioAbertura: Date | null = null;
  operadorNome = '';
  valorAbertura = 0;
  totalVendasDia = 0;
  totalPedidosDia = 0;
  totalEntreguesDia = 0;
  ticketMedioDia = 0;
  ultimoPedido: any = null;
  loading = false;
  nomeAdmin = '';

  showFormAbertura = false;
  formOperador = '';
  formValorInicial: number = 0;

  ngOnInit(): void {
    this.storeService.getStoreStatus()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(status => {
        if (status?.isOpen) {
          this.caixaAberto = true;
          this.horarioAbertura = status.openedAt?.toDate?.() || new Date();
          this.operadorNome = status.openedBy || '';
        } else {
          this.caixaAberto = false;
          this.horarioAbertura = null;
          this.operadorNome = '';
          this.valorAbertura = 0;
        }
      });

    this.authService.currentUser$
      .pipe(
        switchMap(authUser => authUser ? this.authService.getUserData(authUser.uid) : of(null)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(userData => {
        if (userData) {
          this.nomeAdmin = userData.name || 'Admin';
        }
      });

    this.orderService.getAllOrders()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(orders => {
        const hoje = new Date().toDateString();

        const pedidosHoje = orders.filter(o => {
          if (o.status === 'cancelled') return false;
          const d = o.createdAt?.toDate ? o.createdAt.toDate() : new Date(o.createdAt || 0);
          return d.toDateString() === hoje;
        });

        this.totalPedidosDia = pedidosHoje.length;
        this.totalVendasDia = pedidosHoje.reduce((s, o) => s + (o.total || 0), 0);

        const entregues = pedidosHoje.filter(o => o.status === 'delivered');
        this.totalEntreguesDia = entregues.length;
        this.ticketMedioDia = entregues.length > 0
          ? entregues.reduce((s, o) => s + (o.total || 0), 0) / entregues.length
          : 0;

        this.ultimoPedido = pedidosHoje.length > 0 ? pedidosHoje[pedidosHoje.length - 1] : null;
      });
  }

  abrirFormAbertura(): void {
    this.formOperador = this.nomeAdmin;
    this.formValorInicial = 0;
    this.showFormAbertura = true;
  }

  confirmarAberturaCaixa(): void {
    if (!this.formOperador.trim()) return;
    this.loading = true;
    this.storeService.openStore(this.formOperador).then(() => {
      this.caixaAberto = true;
      this.horarioAbertura = new Date();
      this.operadorNome = this.formOperador;
      this.valorAbertura = this.formValorInicial;
      this.showFormAbertura = false;
      this.loading = false;
      this.toastService.success('Caixa aberto com sucesso!');
    }).catch((error) => {
      this.loading = false;
      this.toastService.error('Erro ao abrir caixa');
      console.error(error);
    });
  }

  fecharCaixa(): void {
    if (!confirm('Tem certeza que deseja fechar o caixa?')) return;
    this.loading = true;
    const summary = {
      totalVendas: this.totalVendasDia,
      totalPedidos: this.totalPedidosDia,
      operador: this.operadorNome,
      valorAbertura: this.valorAbertura,
      fechadoEm: new Date()
    };
    this.storeService.closeStore(summary).then(() => {
      this.caixaAberto = false;
      this.horarioAbertura = null;
      this.operadorNome = '';
      this.valorAbertura = 0;
      this.loading = false;
      this.toastService.success('Caixa fechado com sucesso!');
    }).catch((error) => {
      this.loading = false;
      this.toastService.error('Erro ao fechar caixa');
      console.error(error);
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/home']);
  }
}
