import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { DeliveryDashboardComponent } from './pages/dashboard/delivery-dashboard.component';
import { DeliveryRegisterComponent } from './pages/register/delivery-register.component';
import { DeliveryLoginComponent } from './pages/login/delivery-login.component';

const routes: Routes = [
  { path: '', component: DeliveryDashboardComponent },
  { path: 'login', component: DeliveryLoginComponent },
  { path: 'cadastro', component: DeliveryRegisterComponent }
];

@NgModule({
  declarations: [
    DeliveryDashboardComponent,
    DeliveryRegisterComponent,
    DeliveryLoginComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule.forChild(routes)
  ]
})
export class DeliveryModule { }
