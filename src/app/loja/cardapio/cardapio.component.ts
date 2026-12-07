import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Categoria, PratoPublico } from '../../core/models';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { LojaService } from '../loja.service';

/** Cardapio publico com filtro por categoria (RF-001). */
@Component({
  standalone: false,
  selector: 'app-cardapio',
  templateUrl: './cardapio.component.html',
  styleUrls: ['../loja.scss', './cardapio.component.scss'],
})
export class CardapioComponent implements OnInit {
  categorias: Categoria[] = [];
  pratos: PratoPublico[] = [];
  categoriaId: number | null = null;
  carregando = true;
  erro = '';

  constructor(private loja: LojaService, private cart: CartService, private toast: ToastService,
              private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.loja.categorias().subscribe({ next: p => this.categorias = p.content });
    this.route.queryParamMap.subscribe(q => {
      this.categoriaId = q.get('categoria') ? Number(q.get('categoria')) : null;
      this.carregar();
    });
  }

  filtrar(id: number | null): void {
    this.router.navigate([], { queryParams: { categoria: id }, replaceUrl: true });
  }

  carregar(): void {
    this.carregando = true;
    this.erro = '';
    this.loja.cardapio(this.categoriaId).subscribe({
      next: p => { this.pratos = p.content; this.carregando = false; },
      error: e => { this.erro = mensagemErro(e); this.carregando = false; },
    });
  }

  adicionar(prato: PratoPublico, evento: Event): void {
    evento.stopPropagation();
    this.cart.adicionar(prato, 1);
    this.toast.success(`${prato.nome} adicionado ao carrinho`);
  }
}
