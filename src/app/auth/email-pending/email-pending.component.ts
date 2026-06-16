import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  standalone: false,
  selector: 'app-email-pending',
  templateUrl: './email-pending.component.html',
  styleUrls: ['./email-pending.component.scss']
})
export class EmailPendingComponent implements OnInit, OnDestroy {
  private authService  = inject(AuthService);
  private toastService = inject(ToastService);
  private router       = inject(Router);

  email         = '';
  checking      = false;
  resendCooldown = 0;
  private cooldownInterval?: ReturnType<typeof setInterval>;
  private pollInterval?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.email = this.authService.getCurrentEmail() ?? '';
    // Inicia polling a cada 5 segundos para checar se o email foi verificado
    this.pollInterval = setInterval(() => this.silentCheck(), 5000);
  }

  ngOnDestroy(): void {
    clearInterval(this.cooldownInterval);
    clearInterval(this.pollInterval);
  }

  async checkVerification(): Promise<void> {
    this.checking = true;
    const verified = await this.authService.reloadAndCheckVerified();
    this.checking  = false;
    if (verified) {
      this.toastService.success('E-mail verificado com sucesso!');
      this.router.navigate(['/auth/email-confirmado']);
    } else {
      this.toastService.warning('E-mail ainda não verificado. Confira sua caixa de entrada.');
    }
  }

  private async silentCheck(): Promise<void> {
    const verified = await this.authService.reloadAndCheckVerified();
    if (verified) {
      clearInterval(this.pollInterval);
      this.toastService.success('E-mail verificado com sucesso!');
      this.router.navigate(['/auth/email-confirmado']);
    }
  }

  async resendEmail(): Promise<void> {
    if (this.resendCooldown > 0) return;
    try {
      await this.authService.sendVerificationEmail();
      this.toastService.success('E-mail de verificação reenviado!');
      this.startCooldown(60);
    } catch {
      this.toastService.error('Não foi possível reenviar. Tente novamente.');
    }
  }

  private startCooldown(seconds: number): void {
    this.resendCooldown = seconds;
    this.cooldownInterval = setInterval(() => {
      this.resendCooldown--;
      if (this.resendCooldown <= 0) clearInterval(this.cooldownInterval);
    }, 1000);
  }

  goToLogin(): void {
    this.authService.logout();
  }
}
