import { ChangeDetectorRef, Component, inject, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import {
  collection, onSnapshot, doc, updateDoc, Unsubscribe
} from '@angular/fire/firestore';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { FIRESTORE_SINGLETON } from '../../../core/services/firestore-singleton';

type StatusPedido = 'pending' | 'preparing' | 'ready' | 'delivering' | 'delivered' | 'cancelled';

export interface PedidoKanban {
  id:                 string;
  status:             StatusPedido;
  userName:           string;
  items:              { name: string; quantity: number; subtotal?: number }[];
  total:              number;
  taxaEntrega?:       number;
  pagamento?:         string;
  createdAt?:         any;
  statusAtualizadoEm?: any;
}

interface Coluna {
  status:         StatusPedido;
  label:          string;
  icon:           string;
  cor:            string;
  proximoStatus:  StatusPedido | null;
  labelProximo:   string;
  pedidos:        PedidoKanban[];
}

const PROXIMO_STATUS: Partial<Record<StatusPedido, StatusPedido>> = {
  pending:    'preparing',
  preparing:  'ready',
  ready:      'delivering',
  delivering: 'delivered',
};

const LABEL_PROXIMO: Partial<Record<StatusPedido, string>> = {
  pending:    'Iniciar Preparo',
  preparing:  'Marcar Pronto',
  ready:      'Saiu para Entrega',
  delivering: 'Confirmar Entrega',
};

const STATUS_ATIVOS:    StatusPedido[] = ['pending', 'preparing', 'ready', 'delivering'];
const STATUS_HISTORICO: StatusPedido[] = ['delivered', 'cancelled'];

@Component({
  standalone: false,
  selector: 'app-painel-pedidos',
  templateUrl: './painel-pedidos.component.html',
  styleUrls: ['./painel-pedidos.component.scss']
})
export class PainelPedidosComponent implements OnInit, OnDestroy {
  private firestore    = inject(FIRESTORE_SINGLETON);
  private authService  = inject(AuthService);
  private toastService = inject(ToastService);
  private router       = inject(Router);
  private cdr          = inject(ChangeDetectorRef);

  filtro: 'ativos' | 'historico' = 'ativos';
  atualizando = new Set<string>();
  agora       = new Date();

  colunas: Coluna[] = [
    { status: 'pending',    label: 'Novo',       icon: '○',  cor: '#f59e0b', proximoStatus: 'preparing',  labelProximo: 'Iniciar Preparo',     pedidos: [] },
    { status: 'preparing',  label: 'Preparando', icon: '◎',  cor: '#3b82f6', proximoStatus: 'ready',      labelProximo: 'Marcar Pronto',       pedidos: [] },
    { status: 'ready',      label: 'Pronto',     icon: '✓',  cor: '#22c55e', proximoStatus: 'delivering', labelProximo: 'Saiu para Entrega',   pedidos: [] },
    { status: 'delivering', label: 'Saiu',       icon: '▶',  cor: '#a855f7', proximoStatus: 'delivered',  labelProximo: 'Confirmar Entrega',   pedidos: [] },
    { status: 'delivered',  label: 'Entregue',   icon: '★',  cor: '#6b7280', proximoStatus: null,         labelProximo: '',                    pedidos: [] },
  ];

  colunasHistorico: Coluna[] = [
    { status: 'delivered',  label: 'Entregue',  icon: '★',  cor: '#6b7280', proximoStatus: null, labelProximo: '', pedidos: [] },
    { status: 'cancelled',  label: 'Cancelado', icon: '✕',  cor: '#ef4444', proximoStatus: null, labelProximo: '', pedidos: [] },
  ];

  get colunasAtivas(): Coluna[] {
    return this.filtro === 'ativos' ? this.colunas : this.colunasHistorico;
  }

  totalAtivos = 0;

  private todos: PedidoKanban[] = [];
  private unsub?: Unsubscribe;
  private clockInterval?: any;

  ngOnInit(): void {
    this.escutar();
    this.clockInterval = setInterval(() => {
      this.agora = new Date();
      this.cdr.detectChanges();
    }, 30_000); // atualiza "há X min" a cada 30s
  }

  ngOnDestroy(): void {
    this.unsub?.();
    clearInterval(this.clockInterval);
  }

  setFiltro(f: 'ativos' | 'historico'): void {
    this.filtro = f;
    this.distribuir();
  }

  private escutar(): void {
    this.unsub?.();
    // Escuta toda a coleção 'orders' em tempo real
    this.unsub = onSnapshot(
      collection(this.firestore, 'orders'),
      snap => {
        this.todos = snap.docs.map(d => ({ id: d.id, ...d.data() } as PedidoKanban));
        this.distribuir();
        this.cdr.detectChanges();
      },
      err => console.error('[PainelPedidos] onSnapshot error:', err)
    );
  }

  private distribuir(): void {
    const statusAlvo = this.filtro === 'ativos' ? STATUS_ATIVOS : STATUS_HISTORICO;

    // Limpa todas as colunas
    [...this.colunas, ...this.colunasHistorico].forEach(c => c.pedidos = []);

    // Filtra e ordena por criação (mais recente primeiro)
    const filtrados = this.todos
      .filter(p => statusAlvo.includes(p.status))
      .sort((a, b) => {
        const da = this.toDate(a.createdAt);
        const db = this.toDate(b.createdAt);
        return db.getTime() - da.getTime();
      });

    // Distribui nas colunas
    for (const p of filtrados) {
      const coluna = this.colunasAtivas.find(c => c.status === p.status);
      coluna?.pedidos.push(p);
    }

    this.totalAtivos = this.todos.filter(p => STATUS_ATIVOS.includes(p.status)).length;
  }

  async avancar(pedido: PedidoKanban): Promise<void> {
    const proximo = PROXIMO_STATUS[pedido.status];
    if (!proximo || this.atualizando.has(pedido.id)) return;

    this.atualizando.add(pedido.id);
    try {
      await updateDoc(doc(this.firestore, 'orders', pedido.id), {
        status:    proximo,
        updatedAt: new Date()
      });
      const col = this.colunas.find(c => c.status === pedido.status);
      this.toastService.success(
        `#${pedido.id.substring(0,8).toUpperCase()} → ${col?.labelProximo ?? proximo}`
      );
    } catch {
      this.toastService.error('Erro ao atualizar pedido.');
    } finally {
      this.atualizando.delete(pedido.id);
      this.cdr.detectChanges();
    }
  }

  async cancelar(pedido: PedidoKanban): Promise<void> {
    if (this.atualizando.has(pedido.id)) return;
    this.atualizando.add(pedido.id);
    try {
      await updateDoc(doc(this.firestore, 'orders', pedido.id), {
        status:    'cancelled',
        updatedAt: new Date()
      });
      this.toastService.info(`Pedido #${pedido.id.substring(0,8).toUpperCase()} cancelado.`);
    } catch {
      this.toastService.error('Erro ao cancelar pedido.');
    } finally {
      this.atualizando.delete(pedido.id);
      this.cdr.detectChanges();
    }
  }

  // ── Utilitários de tempo ──────────────────────────────────────────

  minutosDecorridos(createdAt: any): number {
    const d = this.toDate(createdAt);
    return Math.floor((this.agora.getTime() - d.getTime()) / 60_000);
  }

  urgencia(min: number): 'ok' | 'warn' | 'crit' {
    if (min < 10) return 'ok';
    if (min < 20) return 'warn';
    return 'crit';
  }

  formatarHora(ts: any): string {
    if (!ts) return '—';
    const d = this.toDate(ts);
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  private toDate(ts: any): Date {
    if (!ts) return new Date(0);
    return ts.toDate ? ts.toDate() : new Date(ts);
  }

  ehAtualizando(id: string): boolean {
    return this.atualizando.has(id);
  }

  pagamentoLabel(p?: string): string {
    const map: Record<string, string> = { pix: 'PIX', credit: 'Crédito', debit: 'Débito', machine: 'Maquininha', cash: 'Dinheiro' };
    return map[p ?? ''] ?? '—';
  }

  logout(): void { this.authService.logout(); }

  readonly Math = Math; // expõe Math.min ao template
}
