import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PratoPublico } from '../../core/models';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { LojaService } from '../loja.service';

/** Detalhe do prato com quantidade e observacoes (RF-002). */
@Component({
  standalone: false,
  selector: 'app-prato-detalhe',
  templateUrl: './prato-detalhe.component.html',
  styleUrls: ['../loja.scss', './prato-detalhe.component.scss'],
})
export class PratoDetalheComponent implements OnInit {
  prato: PratoPublico | null = null;
  quantidade = 1;
  observacoes = '';
  erro = '';

  constructor(private route: ActivatedRoute, private router: Router, private loja: LojaService,
              private cart: CartService, private toast: ToastService) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loja.prato(id).subscribe({
      next: p => this.prato = p,
      error: e => this.erro = mensagemErro(e, 'Prato nao encontrado'),
    });
  }

  alterar(delta: number): void {
    this.quantidade = Math.min(50, Math.max(1, this.quantidade + delta));
  }

  adicionar(irParaCarrinho: boolean): void {
    if (!this.prato) return;
    this.cart.adicionar(this.prato, this.quantidade, this.observacoes);
    this.toast.success(`${this.quantidade}x ${this.prato.nome} no carrinho`);
    this.router.navigate([irParaCarrinho ? '/carrinho' : '/cardapio']);
  }
}
