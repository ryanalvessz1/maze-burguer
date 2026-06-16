import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth, createUserWithEmailAndPassword, sendEmailVerification, signOut } from '@angular/fire/auth';
import { doc, setDoc } from '@angular/fire/firestore';
import { FIRESTORE_SINGLETON } from '../../core/services/firestore-singleton';
import { AuthService } from '../../core/services/auth.service';

function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const pass    = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return pass && confirm && pass !== confirm ? { passwordMismatch: true } : null;
}

@Component({
  standalone: false,
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent implements OnInit {
  private auth        = inject(Auth);
  private authService = inject(AuthService);
  private firestore   = inject(FIRESTORE_SINGLETON);
  private fb          = inject(FormBuilder);
  private router      = inject(Router);
  private cdr         = inject(ChangeDetectorRef);

  form = this.fb.group({
    name:            ['', [Validators.required, Validators.minLength(3)]],
    email:           ['', [Validators.required, Validators.email]],
    phone:           ['', [Validators.required]],
    password:        ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: passwordMatchValidator });

  loading        = false;
  loadingGoogle  = false;
  success        = false;
  errorMsg       = '';

  showPassword        = false;
  showConfirmPassword = false;

  get f() { return this.form.controls; }

  get passwordStrength(): 'fraca' | 'média' | 'forte' {
    const p = this.f.password.value ?? '';
    if (p.length < 8) return 'fraca';
    const checks = [/[A-Z]/.test(p), /[0-9]/.test(p), /[^A-Za-z0-9]/.test(p)];
    const score   = checks.filter(Boolean).length;
    if (score >= 2) return 'forte';
    if (score >= 1) return 'média';
    return 'fraca';
  }

  get passwordsMatch(): boolean {
    const pass    = this.f.password.value;
    const confirm = this.f.confirmPassword.value;
    return !!pass && !!confirm && pass === confirm;
  }

  get confirmTouched(): boolean {
    return !!(this.f.confirmPassword.dirty || this.f.confirmPassword.touched);
  }

  hasUpperCase(password: string): boolean {
    return /[A-Z]/.test(password ?? '');
  }

  hasNumber(password: string): boolean {
    return /[0-9]/.test(password ?? '');
  }

  ngOnInit(): void {
    // Trata retorno do Google redirect (mobile)
    this.authService.getGoogleRedirectResult().then(result => {
      if (!result?.user) return;
      const u = result.user;
      this.authService.saveGoogleUser(u.uid, u.displayName || '', u.email || '')
        .then(() => this.router.navigate(['/home']));
    }).catch(() => {});
  }

  goBack(): void {
    this.router.navigate(['/auth/login']);
  }

  async onSubmit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.loading  = true;
    this.errorMsg = '';

    const { name, email, phone, password } = this.form.value;

    try {
      // ── 1. Criar conta (operação crítica) ──────────────────────────
      const credential = await createUserWithEmailAndPassword(
        this.auth, email!, password!
      );
      const user = credential.user;

      // ── 2. Salvar perfil (não bloqueia — fire and forget) ───────────
      setDoc(doc(this.firestore, 'users', user.uid), {
        id: user.uid, name: name!, email: email!,
        phone: phone!, role: 'customer', createdAt: new Date()
      }).catch(() => {});

      // ── 3. Enviar e-mail de verificação ─────────────────────────────
      //    Não bloqueia o fluxo — conta já está criada se isso falhar
      try { await sendEmailVerification(user); } catch {}

      // ── 4. Deslogar — conta só ativa após verificação ───────────────
      try { await signOut(this.auth); } catch {}

      // ── 5. Sucesso ──────────────────────────────────────────────────
      this.success = true;
      setTimeout(() => this.router.navigate(['/auth/login']), 4000);

    } catch (err: any) {
      const map: Record<string, string> = {
        'auth/email-already-in-use':   'Este e-mail já está cadastrado.',
        'auth/invalid-email':          'E-mail inválido.',
        'auth/weak-password':          'Senha muito fraca. Use no mínimo 8 caracteres.',
        'auth/network-request-failed': 'Sem conexão. Verifique sua internet.',
        'auth/too-many-requests':      'Muitas tentativas. Aguarde alguns minutos.',
      };
      this.errorMsg = map[err?.code ?? ''] ?? 'Erro ao criar conta. Tente novamente.';

    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  async registerWithGoogle(): Promise<void> {
    this.loadingGoogle = true;
    this.errorMsg = '';
    try {
      const result = await this.authService.loginWithGoogle();
      const user = result.user;
      await this.authService.saveGoogleUser(user.uid, user.displayName || '', user.email || '');
      this.router.navigate(['/home']);
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        this.errorMsg = 'Erro ao cadastrar com Google.';
      }
    } finally {
      this.loadingGoogle = false;
      this.cdr.detectChanges();
    }
  }
}
