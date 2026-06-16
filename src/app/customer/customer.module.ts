import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';

import { authGuard } from '../core/guards/auth.guard';
import { HomeComponent } from './pages/home/home.component';
import { ProductDetailComponent } from './pages/product-detail/product-detail.component';
import { CartComponent } from './pages/cart/cart.component';
import { AddressComponent } from './pages/checkout/address/address.component';
import { PaymentComponent } from './pages/checkout/payment/payment.component';
import { OrderTrackingComponent } from './pages/order-tracking/order-tracking.component';
import { OrderHistoryComponent } from './pages/order-history/order-history.component';
import { ReviewComponent } from './pages/review/review.component';
import { ProfileComponent } from './pages/profile/profile.component';

const routes: Routes = [
  {
    path: '',
    component: HomeComponent,
    children: [
      { path: 'perfil', component: ProfileComponent, canActivate: [authGuard] }
    ]
  },
  { path: 'produto/:id', component: ProductDetailComponent },
  { path: 'carrinho', component: CartComponent, canActivate: [authGuard] },
  { path: 'checkout/endereco', component: AddressComponent, canActivate: [authGuard] },
  { path: 'checkout/pagamento', component: PaymentComponent, canActivate: [authGuard] },
  { path: 'pedido/:id', component: OrderTrackingComponent, canActivate: [authGuard] },
  { path: 'acompanhar/:id', component: OrderTrackingComponent, canActivate: [authGuard] },
  { path: 'pedidos', component: OrderHistoryComponent, canActivate: [authGuard] },
  { path: 'avaliar/:id', component: ReviewComponent, canActivate: [authGuard] }
];

@NgModule({
  declarations: [
    HomeComponent,
    ProductDetailComponent,
    CartComponent,
    AddressComponent,
    PaymentComponent,
    OrderTrackingComponent,
    OrderHistoryComponent,
    ReviewComponent,
    ProfileComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    HttpClientModule,
    RouterModule.forChild(routes)
  ]
})
export class CustomerModule {}
