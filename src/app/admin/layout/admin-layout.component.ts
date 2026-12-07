import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter, interval, startWith, switchMap } from 'rxjs';
import { Perfil } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { AdminService } from '../admin.service';

interface ItemMenu { rota: string; rotulo: string; icone: string; perfis: Perfil[]; badge?: 'alertas'; }

const GESTAO: Perfil[] = ['ADMIN', 'GERENTE'];
const EQUIPE: Perfil[] = ['ADMIN', 'GERENTE', 'COZINHEIRO'];

/** Layout do painel: menu lateral filtrado pelo perfil + badge de alertas de estoque (RF-032). */
@Component({
  standalone: false,
  selector: 'app-admin-layout',
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.scss'],
})
export class AdminLayoutComponent implements OnInit, OnDestroy {
  auth = inject(AuthService);
  private admin = inject(AdminService);
  private router = inject(Router);

  alertas = 0;
  menuAberto = false;
  private subs: Subscription[] = [];

  private readonly todos: ItemMenu[] = [
    { rota: 'dashboard', rotulo: 'Dashboard', icone: '📊', perfis: GESTAO },
    { rota: 'cozinha', rotulo: 'Cozinha', icone: '👨‍🍳', perfis: EQUIPE },
    { rota: 'pedidos', rotulo: 'Pedidos', icone: '🧾', perfis: EQUIPE },
    { rota: 'pratos', rotulo: 'Pratos e fichas', icone: '🍔', perfis: GESTAO },
    { rota: 'categorias', rotulo: 'Categorias', icone: '🏷️', perfis: GESTAO },
    { rota: 'ingredientes', rotulo: 'Ingredientes', icone: '🥬', perfis: GESTAO },
    { rota: 'estoque', rotulo: 'Estoque', icone: '📦', perfis: GESTAO, badge: 'alertas' },
    { rota: 'fornecedores', rotulo: 'Fornecedores', icone: '🚚', perfis: GESTAO },
    { rota: 'cotacao', rotulo: 'Cotação', icone: '⚖️', perfis: GESTAO },
    { rota: 'compras', rotulo: 'Compras', icone: '🛒', perfis: GESTAO },
    { rota: 'usuarios', rotulo: 'Usuários', icone: '👥', perfis: ['ADMIN'] },
  ];

  /** RF-043 no menu: cada perfil so ve o que pode acessar. */
  get menu(): ItemMenu[] {
    return this.todos.filter(i => this.auth.temPerfil(...i.perfis));
  }

  ngOnInit(): void {
    if (this.auth.temPerfil(...GESTAO)) {
      this.subs.push(interval(60000).pipe(startWith(0), switchMap(() => this.admin.alertas(0, 1, true)))
        .subscribe({ next: p => this.alertas = p.page.totalElements, error: () => {} }));
    }
    this.subs.push(this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.menuAberto = false));
  }

  ngOnDestroy(): void { this.subs.forEach(s => s.unsubscribe()); }

  sair(): void { this.auth.logout(); }
}
