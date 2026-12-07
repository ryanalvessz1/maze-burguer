import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';

/** Carrinho (RF-003): quantidade, observacoes, subtotal por item e total geral. */
@Component({
  standalone: false,
  selector: 'app-carrinho',
  templateUrl: './carrinho.component.html',
  styleUrls: ['../loja.scss', './carrinho.component.scss'],
})
export class CarrinhoComponent {
  cart = inject(CartService);
  private auth = inject(AuthService);
  private router = inject(Router);

  /** Fluxo 8.1 passo 4: se nao estiver logado, vai para o login e depois volta pro checkout. */
  finalizar(): void {
    if (this.auth.isCliente()) {
      this.router.navigate(['/checkout']);
    } else {
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl: '/checkout' } });
    }
  }
}
