import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { take } from 'rxjs/operators';

@Component({
  standalone: false,
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private returnUrl = '/home';

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    remember: [false],
  });

  showLoginPassword = false;
  loginLoading = false;
  loginError = '';

  showForgot = false;
  forgotEmail = '';
  forgotLoading = false;
  forgotSuccess = false;
  forgotError = '';

  ngOnInit(): void {
    this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/home';

    if (localStorage.getItem('maze_remember') === 'true') {
      const email = localStorage.getItem('maze_email') || '';
      this.loginForm.patchValue({ email, remember: true });
    }

    // Trata retorno do Google redirect (mobile)
    this.auth.getGoogleRedirectResult().then(result => {
      if (!result?.user) return;
      const u = result.user;
      this.auth.getUserData(u.uid).pipe(take(1)).subscribe(data => {
        if (!data) this.auth.saveGoogleUser(u.uid, u.displayName || '', u.email || '');
        this.router.navigateByUrl(this.returnUrl);
      });
    }).catch(() => {});
  }

  onLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    this.loginLoading = true;
    this.loginError = '';

    const { email, password, remember } = this.loginForm.value;

    if (remember) {
      localStorage.setItem('maze_remember', 'true');
      localStorage.setItem('maze_email', email!);
    } else {
      localStorage.removeItem('maze_remember');
      localStorage.removeItem('maze_email');
    }

    this.auth.login(email!, password!).subscribe({
      next: () => {
        this.auth.currentUser$.pipe(take(1)).subscribe((u) => {
          if (!u) return;
          this.auth
            .getUserData(u.uid)
            .pipe(take(1))
            .subscribe((data) => {
              this.loginLoading = false;
              if (data?.role === 'admin') {
                const dest = this.returnUrl === '/home' ? '/admin' : this.returnUrl;
                this.router.navigateByUrl(dest);
              } else {
                const dest = this.returnUrl.startsWith('/admin') ? '/home' : this.returnUrl;
                this.router.navigateByUrl(dest);
              }
            });
        });
      },
      error: (err: any) => {
        this.loginLoading = false;
        this.loginError =
          err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password'
            ? 'E-mail ou senha incorretos.'
            : 'Erro ao entrar. Tente novamente.';
      },
    });
  }

  loginWithGoogle(): void {
    this.loginLoading = true;
    this.loginError = '';
    this.auth.loginWithGoogle()
      .then((result: any) => {
        const user = result.user;
        // Salva perfil se for novo usuário Google
        this.auth.getUserData(user.uid).pipe(take(1)).subscribe(data => {
          if (!data) {
            this.auth.saveGoogleUser(user.uid, user.displayName || '', user.email || '');
          }
          this.loginLoading = false;
          const dest = this.returnUrl === '/home' ? '/home' : this.returnUrl;
          this.router.navigateByUrl(dest);
        });
      })
      .catch((err: any) => {
        this.loginLoading = false;
        const ignored = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/popup-blocked'];
        if (!ignored.includes(err?.code)) {
          this.loginError = 'Erro ao entrar com Google.';
        }
      });
  }

  openForgot(): void {
    this.showForgot = true;
    this.forgotEmail = this.loginForm.get('email')?.value || '';
    this.forgotSuccess = false;
    this.forgotError = '';
  }

  sendPasswordReset(): void {
    const email = this.forgotEmail.trim();
    if (!email) { this.forgotError = 'Digite seu e-mail.'; return; }
    this.forgotLoading = true;
    this.forgotError = '';
    this.auth.sendPasswordReset(email)
      .then(() => { this.forgotSuccess = true; })
      .catch(() => { this.forgotError = 'E-mail não encontrado ou inválido.'; })
      .finally(() => { this.forgotLoading = false; });
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  goToRegister(): void {
    const params = this.returnUrl !== '/home' ? { queryParams: { returnUrl: this.returnUrl } } : {};
    this.router.navigate(['/auth/register'], params);
  }

  get lf() {
    return this.loginForm.controls;
  }
}
