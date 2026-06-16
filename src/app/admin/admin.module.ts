import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { FilterOrdersPipe } from '../shared/pipes/filter-orders.pipe';
import { adminGuard } from '../core/guards/admin.guard';

import { AdminLayoutComponent }   from './admin-layout/admin-layout.component';
import { AdminHomeComponent }     from './pages/home/home.component';
import { AdminProfileComponent }  from './pages/admin-profile/admin-profile.component';
import { DashboardComponent }     from './pages/dashboard/dashboard.component';
import { ProductListComponent }   from './pages/products/product-list/product-list.component';
import { ProductFormComponent }   from './pages/products/product-form/product-form.component';
import { OrderListComponent }     from './pages/orders/order-list/order-list.component';
import { OrderDetailComponent }   from './pages/orders/order-detail/order-detail.component';
import { OrderFormComponent }     from './pages/orders/order-form/order-form.component';
import { CategoriesComponent }    from './pages/categories/categories.component';
import { KitchenComponent }       from './pages/kitchen/kitchen.component';
import { CashRegisterComponent }  from './pages/cash-register/cash-register.component';
import { NoticesComponent }       from './pages/notices/notices.component';
import { SettingsComponent }      from './pages/settings/settings.component';

const routes: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [adminGuard],
    children: [
      { path: '',                      redirectTo: 'home', pathMatch: 'full' },
      { path: 'home',                  component: AdminHomeComponent        },
      { path: 'perfil',                component: AdminProfileComponent      },
      { path: 'dashboard',             component: DashboardComponent        },
      { path: 'pedidos',               component: OrderListComponent        },
      { path: 'pedidos/novo',          component: OrderFormComponent        },
      { path: 'pedidos/:id',           component: OrderDetailComponent      },
      { path: 'cozinha',               component: KitchenComponent          },
      { path: 'produtos',              component: ProductListComponent      },
      { path: 'produtos/novo',         component: ProductFormComponent      },
      { path: 'produtos/editar/:id',   component: ProductFormComponent      },
      { path: 'categorias',            component: CategoriesComponent       },
      { path: 'avisos',                component: NoticesComponent          },
      { path: 'caixa',                 component: CashRegisterComponent     },
      { path: 'configuracoes',         component: SettingsComponent         },
    ]
  }
];

@NgModule({
  declarations: [
    AdminLayoutComponent,
    AdminHomeComponent,
    AdminProfileComponent,
    DashboardComponent,
    ProductListComponent,
    ProductFormComponent,
    OrderListComponent,
    OrderDetailComponent,
    OrderFormComponent,
    CategoriesComponent,
    KitchenComponent,
    CashRegisterComponent,
    NoticesComponent,
    SettingsComponent,
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule.forChild(routes),
    FilterOrdersPipe
  ]
})
export class AdminModule {}
