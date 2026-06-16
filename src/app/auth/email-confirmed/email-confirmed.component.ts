import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Auth, applyActionCode } from '@angular/fire/auth';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  standalone: false,
  selector: 'app-email-confirmed',
  templateUrl: './email-confirmed.component.html',
  styleUrls: ['./email-confirmed.component.scss']
})
export class EmailConfirmedComponent implements OnInit {
  private auth         = inject(Auth);
  private authService  = inject(AuthService);
  private router       = inject(Router);
  private route        = inject(ActivatedRoute);
  private toastService = inject(ToastService);

  verified = false;
  checking = true;
  errorMsg = '';

  async ngOnInit(): Promise<void> {
    const oobCode = this.route.snapshot.queryParamMap.get('oobCode');
    const mode    = this.route.snapshot.queryParamMap.get('mode');

    try {
      if (mode === 'verifyEmail' && oobCode) {
        // Aplica o código de verificação recebido via URL
        await applyActionCode(this.auth, oobCode);

        // Recarrega o usuário local (se estiver logado) para refletir emailVerified
        await this.authService.reloadAndCheckVerified();

        this.verified = true;
        this.toastService.success('E-mail verificado com sucesso!');
        setTimeout(() => this.router.navigate(['/home']), 3000);

      } else {
        // Chegou sem oobCode — verifica se já foi verificado anteriormente
        const isVerified = await this.authService.reloadAndCheckVerified();
        if (isVerified) {
          this.verified = true;
          setTimeout(() => this.router.navigate(['/home']), 3000);
        } else {
          this.errorMsg = 'Link inválido ou já utilizado. Solicite um novo e-mail de verificação.';
        }
      }
    } catch (err: any) {
      this.errorMsg = this.mapError(err?.code ?? '');
    } finally {
      this.checking = false;
    }
  }

  private mapError(code: string): string {
    const map: Record<string, string> = {
      'auth/invalid-action-code': 'Link inválido ou já utilizado. Solicite um novo.',
      'auth/expired-action-code': 'Link expirado. Solicite um novo e-mail de verificação.',
      'auth/user-disabled':       'Conta desativada. Entre em contato com o suporte.',
      'auth/user-not-found':      'Usuário não encontrado.',
    };
    return map[code] ?? 'Erro ao verificar e-mail. Tente novamente.';
  }

  async resendEmail(): Promise<void> {
    try {
      await this.authService.sendVerificationEmail();
      this.toastService.success('Novo e-mail de verificação enviado!');
    } catch {
      this.toastService.error('Não foi possível reenviar. Verifique se você está logado.');
    }
  }

  goToLogin(): void {
    this.router.navigate(['/auth/login']);
  }

  goToHome(): void {
    this.router.navigate(['/home']);
  }
}
