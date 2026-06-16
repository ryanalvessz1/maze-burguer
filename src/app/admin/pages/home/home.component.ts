import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { StoreService } from '../../../services/store.service';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';
import { take } from 'rxjs';

@Component({
  standalone: false,
  selector: 'app-admin-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class AdminHomeComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private sanitizer = inject(DomSanitizer);
  private storeService = inject(StoreService);
  private toastService = inject(ToastService);
  private authService = inject(AuthService);

  showProfileMenu = false;
  isStoreOpen = false;
  openingStore = false;

  cards = [
    {
      icon: 'chef',
      title: 'Kitchen Display',
      subtitle: 'Sistema de cozinha',
      path: '/admin/cozinha'
    },
    {
      icon: 'chart',
      title: 'Dashboard',
      subtitle: 'Relatórios e análises',
      path: '/admin/dashboard'
    },
    {
      icon: 'dollar',
      title: 'Caixa',
      subtitle: 'Gestão financeira',
      path: '/admin/caixa'
    },
    {
      icon: 'burger',
      title: 'Cardápio',
      subtitle: 'Gerenciar produtos',
      path: '/admin/produtos'
    },
    {
      icon: 'list',
      title: 'Pedidos',
      subtitle: 'Gerenciar pedidos',
      path: '/admin/pedidos'
    },
    {
      icon: 'gear',
      title: 'Configurações',
      subtitle: 'Ajustes do sistema',
      path: '/admin/configuracoes'
    }
  ];

  ngOnInit(): void {
    this.storeService.getStoreStatus().subscribe(status => {
      console.log('[LOJA] Status update:', status);
      this.isStoreOpen = status?.isOpen ?? false;
    });
  }

  ngOnDestroy(): void {
    console.log('[LOJA] Admin home component destroyed');
  }

  navigate(path: string): void {
    this.router.navigate([path]);
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  toggleProfileMenu(): void {
    this.showProfileMenu = !this.showProfileMenu;
  }

  toggleLojaStatus(): void {
    if (this.isStoreOpen) {
      this.fecharLoja();
    } else {
      this.abrirLoja();
    }
  }

  private abrirLoja(): void {
    this.openingStore = true;
    console.log('[LOJA] Abrindo loja...');
    this.storeService.openStore('Admin').then(() => {
      console.log('[LOJA] Loja aberta com sucesso');
      this.isStoreOpen = true;
      this.openingStore = false;
      this.toastService.success('Loja aberta com sucesso!');
    }).catch((err) => {
      console.error('[LOJA] Erro ao abrir:', err);
      this.openingStore = false;
      this.toastService.error('Erro ao abrir a loja');
    });
  }

  private fecharLoja(): void {
    this.openingStore = true;
    this.storeService.closeStore({}).then(() => {
      this.isStoreOpen = false;
      this.openingStore = false;
      this.toastService.info('Loja fechada');
    }).catch(() => {
      this.openingStore = false;
      this.toastService.error('Erro ao fechar a loja');
    });
  }

  getIcon(iconType: string): SafeHtml {
    const svgs: Record<string, string> = {
      chef: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z"/>
        <line x1="6" y1="17" x2="18" y2="17"/>
        <line x1="6" y1="13" x2="18" y2="13"/>
      </svg>`,
      chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="20" x2="18" y2="10"/>
        <line x1="12" y1="20" x2="12" y2="4"/>
        <line x1="6" y1="20" x2="6" y2="14"/>
        <line x1="2" y1="20" x2="22" y2="20"/>
      </svg>`,
      dollar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="12" y1="1" x2="12" y2="23"/>
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
      </svg>`,
      burger: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 11l19-9-9 19-2-8-8-2z"/>
      </svg>`,
      list: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="8" y1="6" x2="21" y2="6"/>
        <line x1="8" y1="12" x2="21" y2="12"/>
        <line x1="8" y1="18" x2="21" y2="18"/>
        <line x1="3" y1="6" x2="3.01" y2="6"/>
        <line x1="3" y1="12" x2="3.01" y2="12"/>
        <line x1="3" y1="18" x2="3.01" y2="18"/>
      </svg>`,
      gear: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="3"/>
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
      </svg>`,
    };
    return this.sanitizer.bypassSecurityTrustHtml(svgs[iconType] ?? '');
  }
}
