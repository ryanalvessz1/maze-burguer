import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { LojaService } from '../loja.service';

/** Checkout (RF-006): resumo + endereco + pagamento simulado. */
@Component({
  standalone: false,
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['../loja.scss', './checkout.component.scss'],
})
export class CheckoutComponent implements OnInit {
  cart = inject(CartService);
  private auth = inject(AuthService);
  private loja = inject(LojaService);
  private router = inject(Router);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  enviando = false;
  faltas: string[] = [];

  formas = [
    { valor: 'PIX', rotulo: 'PIX' },
    { valor: 'CREDITO', rotulo: 'Cartão de crédito' },
    { valor: 'DEBITO', rotulo: 'Cartão de débito' },
    { valor: 'DINHEIRO', rotulo: 'Dinheiro na entrega' },
  ];

  form = this.fb.nonNullable.group({
    enderecoEntrega: [this.auth.usuario()?.endereco ?? '', [Validators.required, Validators.maxLength(255)]],
    formaPagamento: ['PIX', Validators.required],
    observacoes: ['', Validators.maxLength(500)],
  });

  ngOnInit(): void {
    if (this.cart.itens().length === 0) {
      this.router.navigate(['/carrinho']);
    }
  }

  confirmar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.enviando = true;
    this.faltas = [];
    const { enderecoEntrega, formaPagamento, observacoes } = this.form.getRawValue();
    this.loja.criarPedido(this.cart.itens(), enderecoEntrega, formaPagamento, observacoes).subscribe({
      next: pedido => {
        this.cart.limpar();
        this.toast.success('Pedido confirmado!');
        this.router.navigate(['/meus-pedidos', pedido.id], { queryParams: { novo: 1 } });
      },
      error: (e: HttpErrorResponse) => {
        this.enviando = false;
        // RN03: 422 com a lista do que falta no estoque
        if (e.status === 422 && e.error?.detalhes?.length) {
          this.faltas = e.error.detalhes;
          this.toast.error('Alguns itens estão sem estoque no momento');
        } else {
          this.toast.error(mensagemErro(e));
        }
      },
    });
  }
}
