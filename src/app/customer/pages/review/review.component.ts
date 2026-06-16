import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, Validators } from '@angular/forms';
import { Auth } from '@angular/fire/auth';
import { OrderService } from '../../../services/order.service';

@Component({
  standalone: false,
  selector: 'app-review',
  templateUrl: './review.component.html',
  styleUrls: ['./review.component.scss']
})
export class ReviewComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private auth = inject(Auth);
  private orderService = inject(OrderService);

  orderId = this.route.snapshot.paramMap.get('id')!;
  rating = 0;
  hoveredRating = 0;
  loading = false;
  submitted = false;

  form = this.fb.group({
    comment: ['', Validators.required]
  });

  stars = [1, 2, 3, 4, 5];

  setRating(n: number): void { this.rating = n; }

  onSubmit(): void {
    if (!this.rating) return;
    this.loading = true;
    const uid = this.auth.currentUser?.uid || '';

    this.orderService.saveReview({
      orderId: this.orderId,
      userId: uid,
      rating: this.rating as any,
      comment: this.form.get('comment')?.value || ''
    }).then(() => {
      this.loading = false;
      this.submitted = true;
      setTimeout(() => this.router.navigate(['/home/pedidos']), 2000);
    });
  }

  goBack(): void { this.router.navigate(['/home/pedido', this.orderId]); }
}

