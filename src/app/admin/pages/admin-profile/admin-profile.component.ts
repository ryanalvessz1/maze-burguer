import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Auth, user } from '@angular/fire/auth';
import { Observable, Subject } from 'rxjs';
import { takeUntil, filter, switchMap } from 'rxjs/operators';

import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../models/user.model';

@Component({
  standalone: false,
  selector: 'app-admin-profile',
  templateUrl: './admin-profile.component.html',
  styleUrls: ['./admin-profile.component.scss']
})
export class AdminProfileComponent implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private router = inject(Router);
  private auth = inject(Auth);
  private destroy$ = new Subject<void>();

  currentUser$ = user(this.auth);
  userData$!: Observable<User | null>;

  ngOnInit(): void {
    this.userData$ = this.currentUser$.pipe(
      filter(u => !!u),
      switchMap(u => this.authService.getUserData(u!.uid)),
      takeUntil(this.destroy$)
    );
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  logout(): void {
    this.authService.logout();
  }

  goBack(): void {
    this.router.navigate(['/admin/home']);
  }
}
