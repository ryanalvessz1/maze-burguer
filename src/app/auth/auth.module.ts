import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { LoginComponent }          from './login/login.component';
import { RegisterComponent }       from './register/register.component';
import { EmailPendingComponent }   from './email-pending/email-pending.component';
import { EmailConfirmedComponent } from './email-confirmed/email-confirmed.component';

const routes: Routes = [
  { path: '',                        redirectTo: 'login', pathMatch: 'full' },
  { path: 'login',                   component: LoginComponent },
  { path: 'register',                component: RegisterComponent },
  { path: 'aguardando-verificacao',  component: EmailPendingComponent },
  { path: 'email-confirmado',        component: EmailConfirmedComponent },
];

@NgModule({
  declarations: [
    LoginComponent,
    RegisterComponent,
    EmailPendingComponent,
    EmailConfirmedComponent,
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule.forChild(routes)
  ]
})
export class AuthModule {}
