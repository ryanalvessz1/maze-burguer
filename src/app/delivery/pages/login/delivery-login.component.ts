import { Component, OnInit, inject, Injector, runInInjectionContext } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, Validators } from '@angular/forms';
import { Auth } from '@angular/fire/auth';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { DeliveryService } from '../../../services/delivery.service';

@Component({
  standalone: false,
  selector: 'app-delivery-login',
  templateUrl: './delivery-login.component.html',
  styleUrls: ['./delivery-login.component.scss']
})
export class DeliveryLoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private deliveryService = inject(DeliveryService);
  private router = inject(Router);
  private firebaseAuth = inject(Auth);
  private injector = inject(Injector);

  form = this.fb.group({
    email:    ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    remember: [false]
  });

  loading = false;
  loadingGoogle = false;
  errorMsg = '';
  showPassword = false;

  showForgot = false;
  forgotEmail = '';
  forgotLoading = false;
  forgotSuccess = false;
  forgotError = '';

  get f() { return this.form.controls; }

  ngOnInit(): void {
    // Preencher e-mail salvo
    if (localStorage.getItem('delivery_remember') === 'true') {
      const email = localStorage.getItem('delivery_email') || '';
      this.form.patchValue({ email, remember: true });
    }

    // Redirecionar se já logado como entregador
    this.firebaseAuth.authStateReady().then(() => {
      runInInjectionContext(this.injector, async () => {
        const user = this.firebaseAuth.currentUser;
        if (!user) return;
        const deliverer = await firstValueFrom(this.deliveryService.getDeliverer(user.uid));
        if (deliverer) this.router.navigate(['/entregador']);
      });
    });

    // Tratar retorno do Google redirect (mobile)
    this.authService.getGoogleRedirectResult().then(result => {
      if (!result?.user) return;
      runInInjectionContext(this.injector, async () => {
        const deliverer = await firstValueFrom(this.deliveryService.getDeliverer(result.user.uid));
        if (deliverer) {
          this.router.navigate(['/entregador']);
        } else {
          this.router.navigate(['/entregador/cadastro']);
        }
      });
    }).catch(() => {});
  }

  async onLogin(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.loading = true;
    this.errorMsg = '';

    const { email, password, remember } = this.form.value;

    if (remember) {
      localStorage.setItem('delivery_remember', 'true');
      localStorage.setItem('delivery_email', email!);
    } else {
      localStorage.removeItem('delivery_remember');
      localStorage.removeItem('delivery_email');
    }

    try {
      const credential = await firstValueFrom(this.authService.login(email!, password!));
      const user = credential.user;
      if (!user) throw new Error('Falha na autenticação');

      const deliverer = await runInInjectionContext(this.injector, () =>
        firstValueFrom(this.deliveryService.getDeliverer(user.uid))
      );

      this.router.navigate(deliverer ? ['/entregador'] : ['/entregador/cadastro']);
    } catch (err: any) {
      const code = err?.code || '';
      this.errorMsg = (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found'))
        ? 'E-mail ou senha incorretos.'
        : 'Erro ao entrar. Tente novamente.';
    } finally {
      this.loading = false;
    }
  }

  async loginWithGoogle(): Promise<void> {
    this.loadingGoogle = true;
    this.errorMsg = '';
    try {
      const result = await this.authService.loginWithGoogle();
      // result é null no mobile (redirect) — ngOnInit trata o retorno
      if (!result?.user) return;
      const deliverer = await runInInjectionContext(this.injector, () =>
        firstValueFrom(this.deliveryService.getDeliverer(result.user.uid))
      );
      this.router.navigate(deliverer ? ['/entregador'] : ['/entregador/cadastro']);
    } catch (err: any) {
      const ignoredCodes = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/popup-blocked'];
      if (!ignoredCodes.includes(err?.code)) {
        this.errorMsg = 'Erro ao entrar com Google. Tente novamente.';
      }
    } finally {
      this.loadingGoogle = false;
    }
  }

  goToRegister(): void {
    this.router.navigate(['/entregador/cadastro']);
  }

  goToSite(): void {
    this.router.navigate(['/']);
  }

  openForgot(): void {
    this.showForgot = true;
    this.forgotEmail = this.form.get('email')?.value || '';
    this.forgotSuccess = false;
    this.forgotError = '';
  }

  sendPasswordReset(): void {
    const email = this.forgotEmail.trim();
    if (!email) { this.forgotError = 'Digite seu e-mail.'; return; }
    this.forgotLoading = true;
    this.forgotError = '';
    this.authService.sendPasswordReset(email)
      .then(() => { this.forgotSuccess = true; })
      .catch(() => { this.forgotError = 'E-mail não encontrado ou inválido.'; })
      .finally(() => { this.forgotLoading = false; });
  }
}
