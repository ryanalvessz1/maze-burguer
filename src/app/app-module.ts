import { LOCALE_ID, DEFAULT_CURRENCY_CODE, NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { CommonModule, registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localePt from '@angular/common/locales/pt';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';

import { AppRoutingModule } from './app-routing-module';
import { App } from './app';
import { ToastComponent } from './shared/components/toast/toast.component';
import { authInterceptor } from './core/interceptors/auth.interceptor';

// Formata moeda/datas no padrao brasileiro: R$ 39,90 | 07/12/2026
registerLocaleData(localePt);

@NgModule({
  declarations: [App, ToastComponent],
  imports: [CommonModule, BrowserModule, AppRoutingModule],
  providers: [
    provideBrowserGlobalErrorListeners(),
    // HttpClient + interceptor que coloca o JWT em toda requisicao (RF-042)
    provideHttpClient(withInterceptors([authInterceptor])),
    // Chart.js via ng2-charts (dashboard e historico de precos)
    provideCharts(withDefaultRegisterables()),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    { provide: DEFAULT_CURRENCY_CODE, useValue: 'BRL' },
  ],
  bootstrap: [App],
})
export class AppModule {}
