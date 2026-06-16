import { ChangeDetectorRef, Component, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { doc, onSnapshot } from '@angular/fire/firestore';
import { trigger, transition, style, animate } from '@angular/animations';
import { FIRESTORE_SINGLETON } from '../../../core/services/firestore-singleton';

type StatusPedido = 'pending' | 'accepted' | 'preparing' | 'ready' | 'delivering' | 'delivered' | 'cancelled';

interface PedidoLive {
  id: string;
  status: StatusPedido;
  userName: string;
  items: any[];
  total: number;
  deliveryCode?: string;
  createdAt?: any;
  updatedAt?: any;
}

const STATUS_STEPS: StatusPedido[] = ['pending', 'accepted', 'preparing', 'ready', 'delivering', 'delivered'];

const STATUS_INFO: Record<StatusPedido, { label: string; msg: string }> = {
  pending:    { label: 'Pedido recebido',    msg: 'Aguardando confirmação da loja...' },
  accepted:   { label: 'Aceito',             msg: 'Seu pedido foi aceito! Em breve começaremos o preparo.' },
  preparing:  { label: 'Em preparo',         msg: 'Seu pedido está sendo preparado.' },
  ready:      { label: 'Pronto',             msg: 'Pedido pronto! Aguardando entregador.' },
  delivering: { label: 'Saiu para entrega',  msg: 'O entregador está a caminho!' },
  delivered:  { label: 'Entregue',           msg: 'Pedido entregue. Bom apetite!' },
  cancelled:  { label: 'Cancelado',          msg: 'Pedido cancelado.' },
};

@Component({
  standalone: false,
  selector: 'app-acompanhar-pedido',
  templateUrl: './acompanhar-pedido.component.html',
  styleUrls: ['./acompanhar-pedido.component.scss'],
  animations: [
    trigger('slideUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(30px)' }),
        animate('400ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ]
})
export class AcompanharPedidoComponent implements OnInit, OnDestroy {
  private route     = inject(ActivatedRoute);
  private router    = inject(Router);
  private firestore = inject(FIRESTORE_SINGLETON);
  private cdr       = inject(ChangeDetectorRef);

  pedidoId = '';
  pedido: PedidoLive | null = null;
  statusSteps = STATUS_STEPS;
  statusInfo  = STATUS_INFO;

  private unsub?: () => void;

  ngOnInit(): void {
    this.pedidoId = this.route.snapshot.paramMap.get('id')!;

    // onSnapshot — escuta mudanças em tempo real no Firestore
    this.unsub = onSnapshot(
      doc(this.firestore, 'orders', this.pedidoId),
      snap => {
        if (snap.exists()) {
          this.pedido = { id: snap.id, ...snap.data() } as PedidoLive;
          this.cdr.detectChanges();
        }
      },
      err => console.error('onSnapshot error:', err)
    );
  }

  ngOnDestroy(): void {
    this.unsub?.();
  }

  getElapsedTime(createdAt: any): string {
    if (!createdAt) return '—';
    const now = new Date();
    const created = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
    const diff = Math.max(0, Math.floor((now.getTime() - created.getTime()) / 1000));

    if (diff < 60) return `${diff}s`;
    if (diff < 3600) return `${Math.floor(diff / 60)}min`;
    return `${Math.floor(diff / 3600)}h`;
  }

  voltar(): void {
    this.router.navigate(['/home']);
  }
}
