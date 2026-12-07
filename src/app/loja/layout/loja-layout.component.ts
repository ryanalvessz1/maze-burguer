import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';

/** Cabecalho e rodape da loja (cardapio, carrinho, meus pedidos). */
@Component({
  standalone: false,
  selector: 'app-loja-layout',
  templateUrl: './loja-layout.component.html',
  styleUrls: ['./loja-layout.component.scss'],
})
export class LojaLayoutComponent {
  auth = inject(AuthService);
  cart = inject(CartService);
  menuAberto = false;

  sair(): void {
    this.menuAberto = false;
    this.auth.logout();
  }
}
