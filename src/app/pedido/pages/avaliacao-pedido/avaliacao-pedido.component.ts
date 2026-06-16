import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { OrderService } from '../../../services/order.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  standalone: false,
  selector: 'app-avaliacao-pedido',
  templateUrl: './avaliacao-pedido.component.html',
  styleUrls: ['./avaliacao-pedido.component.scss']
})
export class AvaliacaoPedidoComponent {
  private route        = inject(ActivatedRoute);
  private router       = inject(Router);
  private auth         = inject(Auth);
  private orderService = inject(OrderService);
  private toastService = inject(ToastService);
  private fb           = inject(FormBuilder);
  private cdr          = inject(ChangeDetectorRef);

  pedidoId    = this.route.snapshot.paramMap.get('id')!;
  rating      = 0;
  hoverRating = 0;
  stars       = [1, 2, 3, 4, 5];
  loading     = false;
  sent        = false;

  form = this.fb.group({
    comment: ['', [Validators.required, Validators.minLength(5)]]
  });

  async enviar(): Promise<void> {
    if (!this.rating) return;
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    this.loading = true;

    try {
      this.sent = true;
      this.toastService.success('Avaliação enviada! Obrigado.');
      setTimeout(() => this.router.navigate(['/cardapio']), 2500);
    } catch {
      this.toastService.error('Erro ao enviar avaliação. Tente novamente.');
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  voltar(): void { this.router.navigate(['/acompanhar', this.pedidoId]); }
}
