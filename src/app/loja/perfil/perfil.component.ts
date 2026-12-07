import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';

/** Dados do cliente (nome, telefone e endereco padrao de entrega). */
@Component({
  standalone: false,
  selector: 'app-perfil',
  templateUrl: './perfil.component.html',
  styleUrls: ['../loja.scss'],
})
export class PerfilComponent implements OnInit {
  auth = inject(AuthService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);
  salvando = false;

  form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(120)]],
    telefone: ['', Validators.maxLength(20)],
    endereco: ['', Validators.maxLength(255)],
  });

  ngOnInit(): void {
    this.auth.me().subscribe(u => this.form.patchValue({ nome: u.nome, telefone: u.telefone ?? '', endereco: u.endereco ?? '' }));
  }

  salvar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.salvando = true;
    this.auth.atualizarPerfil(this.form.getRawValue()).subscribe({
      next: () => { this.salvando = false; this.toast.success('Dados atualizados'); },
      error: e => { this.salvando = false; this.toast.error(mensagemErro(e)); },
    });
  }
}
