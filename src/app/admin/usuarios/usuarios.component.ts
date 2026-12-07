import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Page, Perfil, Usuario } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { mensagemErro } from '../../core/services/api.service';
import { AdminService } from '../admin.service';

/** Gestao de usuarios internos (RF-041) - somente ADMIN. Clientes se cadastram sozinhos. */
@Component({
  standalone: false,
  selector: 'app-usuarios',
  templateUrl: './usuarios.component.html',
})
export class UsuariosComponent implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);
  auth = inject(AuthService);

  pagina: Page<Usuario> | null = null;
  filtro = { nome: '', perfil: null as Perfil | null, page: 0 };
  perfis: Perfil[] = ['ADMIN', 'GERENTE', 'COZINHEIRO', 'CLIENTE'];
  perfisInternos: Perfil[] = ['ADMIN', 'GERENTE', 'COZINHEIRO'];
  editando: Usuario | null = null;
  modalAberto = false;

  form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [Validators.minLength(6), Validators.maxLength(72)]],
    perfil: ['COZINHEIRO' as Perfil, Validators.required],
    telefone: ['', Validators.maxLength(20)],
    status: ['ATIVO'],
  });

  ngOnInit(): void { this.carregar(); }

  carregar(): void {
    this.admin.usuarios(this.filtro).subscribe({ next: p => this.pagina = p, error: e => this.toast.error(mensagemErro(e)) });
  }
  buscar(): void { this.filtro.page = 0; this.carregar(); }
  irPara(page: number): void { this.filtro.page = page; this.carregar(); }

  abrir(u?: Usuario): void {
    this.editando = u ?? null;
    this.form.reset({ nome: u?.nome ?? '', email: u?.email ?? '', senha: '', perfil: u?.perfil ?? 'COZINHEIRO',
                      telefone: u?.telefone ?? '', status: u?.status ?? 'ATIVO' });
    // senha obrigatoria so na criacao
    const senha = this.form.controls.senha;
    senha.setValidators(u ? [Validators.minLength(6), Validators.maxLength(72)]
                           : [Validators.required, Validators.minLength(6), Validators.maxLength(72)]);
    senha.updateValueAndValidity();
    this.modalAberto = true;
  }

  salvar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const dados = { ...v, senha: v.senha || null, telefone: v.telefone || null };
    this.admin.salvarUsuario(this.editando?.id ?? null, dados).subscribe({
      next: () => { this.toast.success('Usuário salvo'); this.modalAberto = false; this.carregar(); },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }

  desativar(u: Usuario): void {
    if (!confirm(`Desativar ${u.nome}? Ele não conseguirá mais entrar no sistema.`)) return;
    this.admin.desativarUsuario(u.id).subscribe({
      next: () => { this.toast.success('Usuário desativado'); this.carregar(); },
      error: e => this.toast.error(mensagemErro(e)),
    });
  }
}
