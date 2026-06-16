import { Component, inject, OnInit, DestroyRef } from '@angular/core';
import { Observable, switchMap, of } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { StoreService } from '../../services/store.service';
import { User } from '../../models/user.model';

@Component({
  standalone: false,
  selector: 'app-admin-layout',
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.scss']
})
export class AdminLayoutComponent implements OnInit {
  private authService  = inject(AuthService);
  private storeService = inject(StoreService);
  private router       = inject(Router);
  private destroyRef = inject(DestroyRef);

  isOpen$!: Observable<boolean>;
  userName = '';
  userEmail = '';
  showProfileMenu = false;

  ngOnInit(): void {
    this.isOpen$ = this.storeService.isOpen();

    this.authService.currentUser$
      .pipe(
        switchMap(authUser => authUser ? this.authService.getUserData(authUser.uid) : of(null)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(userData => {
        if (userData) {
          this.userName = userData.name || 'Usuário';
          this.userEmail = userData.email || '';
        }
      });
  }

  toggleProfileMenu(): void {
    this.showProfileMenu = !this.showProfileMenu;
  }

  closeProfileMenu(): void {
    this.showProfileMenu = false;
  }

  goToProfile(): void {
    this.showProfileMenu = false;
    this.router.navigate(['/admin/perfil']);
  }

  logout(): void {
    this.authService.logout();
  }
}
