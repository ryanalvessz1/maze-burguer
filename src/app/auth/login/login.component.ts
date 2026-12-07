import { Component, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';

/** Login unico para todos os perfis (RF-005 / RF-038). */
@Component({
  standalone: false,
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['../auth.scss'],
})
export class LoginComponent {
  enviando = false;
  returnUrl: string | null;
  private fb = inject(FormBuilder);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
  });

  constructor(private auth: AuthService, private router: Router,
              private toast: ToastService, route: ActivatedRoute) {
    this.returnUrl = route.snapshot.queryParamMap.get('returnUrl');
  }

  entrar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.enviando = true;
    const { email, senha } = this.form.getRawValue();
    this.auth.login(email, senha).subscribe({
      next: r => {
        this.toast.success(`Bem-vindo(a), ${r.usuario.nome.split(' ')[0]}!`);
        // Volta para a pagina de origem (ex: cliente que veio do carrinho vai pro checkout),
        // desde que seja da area do seu perfil; senao vai para a tela inicial do perfil.
        const cliente = r.usuario.perfil === 'CLIENTE';
        const rotaAdmin = !!this.returnUrl?.startsWith('/admin');
        const podeVoltar = !!this.returnUrl && (cliente ? !rotaAdmin : rotaAdmin);
        this.router.navigateByUrl(podeVoltar ? this.returnUrl! : this.auth.rotaInicial());
      },
      error: e => { this.enviando = false; this.toast.error(mensagemErro(e, 'Email ou senha invalidos')); },
    });
  }

  preencher(email: string): void {
    this.form.setValue({ email, senha: 'senha123' });
  }
}
