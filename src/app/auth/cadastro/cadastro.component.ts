import { Component, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';

/** Cadastro publico de cliente (RF-004 / RF-039). */
@Component({
  standalone: false,
  selector: 'app-cadastro',
  templateUrl: './cadastro.component.html',
  styleUrls: ['../auth.scss'],
})
export class CadastroComponent {
  enviando = false;
  returnUrl: string | null;
  private fb = inject(FormBuilder);

  form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [Validators.required, Validators.minLength(6)]],
    telefone: ['', [Validators.required, Validators.pattern(/^[0-9()\-\s+]{10,20}$/)]],
    endereco: ['', [Validators.required, Validators.maxLength(255)]],
  });

  constructor(private auth: AuthService, private router: Router,
              private toast: ToastService, route: ActivatedRoute) {
    this.returnUrl = route.snapshot.queryParamMap.get('returnUrl');
  }

  cadastrar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.enviando = true;
    this.auth.register(this.form.getRawValue()).subscribe({
      next: () => {
        this.toast.success('Conta criada com sucesso!');
        this.router.navigateByUrl(this.returnUrl ?? '/cardapio');
      },
      error: e => { this.enviando = false; this.toast.error(mensagemErro(e)); },
    });
  }

  invalido(campo: 'nome' | 'email' | 'senha' | 'telefone' | 'endereco'): boolean {
    const c = this.form.controls[campo];
    return c.touched && c.invalid;
  }
}
