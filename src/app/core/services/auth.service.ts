import { Injectable, inject } from '@angular/core';
import {
  Auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  user,
  sendEmailVerification,
  sendPasswordResetEmail,
  ActionCodeSettings,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
} from '@angular/fire/auth';
import { doc, setDoc, getDoc, serverTimestamp } from '@angular/fire/firestore';
import { Router } from '@angular/router';
import { from, Observable, switchMap, of } from 'rxjs';
import { User } from '../../models/user.model';
import { FIRESTORE_SINGLETON } from './firestore-singleton';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth = inject(Auth);
  private firestore = inject(FIRESTORE_SINGLETON);
  private router = inject(Router);

  get currentUser$(): Observable<any> {
    return user(this.auth);
  }

  register(name: string, email: string, phone: string, password: string): Observable<any> {
    return from(createUserWithEmailAndPassword(this.auth, email, password)).pipe(
      switchMap((credential) => {
        const userData: User = {
          id: credential.user.uid,
          name,
          email,
          phone,
          role: 'customer',
          createdAt: serverTimestamp(),
        };
        return from(setDoc(doc(this.firestore, 'users', credential.user.uid), userData));
      }),
    );
  }

  login(email: string, password: string): Observable<any> {
    return from(signInWithEmailAndPassword(this.auth, email, password));
  }

  logout(): void {
    signOut(this.auth).then(() => this.router.navigate(['/auth/login']));
  }

  getUserData(uid: string): Observable<User | null> {
    return from(getDoc(doc(this.firestore, 'users', uid))).pipe(
      switchMap(snap => {
        if (!snap.exists()) return of(null);
        const data = { id: snap.id, ...snap.data() } as User;
        return of(data);
      })
    );
  }

  isAdmin(): Observable<boolean> {
    return this.currentUser$.pipe(
      switchMap((u) => (u ? this.getUserData(u.uid) : of(null))),
      switchMap((userData) => of(userData?.role === 'admin')),
    );
  }

  isAdminOrOperador(): Observable<boolean> {
    return this.currentUser$.pipe(
      switchMap((u) => (u ? this.getUserData(u.uid) : of(null))),
      switchMap((userData) => of(userData?.role === 'admin' || userData?.role === 'operador')),
    );
  }

  sendVerificationEmail(): Promise<void> {
    const firebaseUser = this.auth.currentUser;
    if (!firebaseUser) return Promise.reject(new Error('Usuário não autenticado'));
    const settings: ActionCodeSettings = {
      url: `${window.location.origin}/auth/email-confirmado`,
      handleCodeInApp: true,
    };
    return sendEmailVerification(firebaseUser, settings);
  }

  async reloadAndCheckVerified(): Promise<boolean> {
    const firebaseUser = this.auth.currentUser;
    if (!firebaseUser) return false;
    await firebaseUser.reload();
    return firebaseUser.emailVerified;
  }

  getCurrentEmail(): string | null {
    return this.auth.currentUser?.email ?? null;
  }

  sendPasswordReset(email: string): Promise<void> {
    return sendPasswordResetEmail(this.auth, email);
  }

  loginWithGoogle(): Promise<any> {
    const provider = new GoogleAuthProvider();
    const isMobile = /iPhone|iPad|Android|Mobi/i.test(navigator.userAgent);
    if (isMobile) {
      return signInWithRedirect(this.auth, provider);
    }
    return signInWithPopup(this.auth, provider);
  }

  getGoogleRedirectResult(): Promise<any> {
    return getRedirectResult(this.auth);
  }

  saveGoogleUser(uid: string, name: string, email: string): Promise<void> {
    return setDoc(doc(this.firestore, 'users', uid), {
      id: uid, name, email, phone: '', role: 'customer', createdAt: serverTimestamp(),
    }, { merge: true });
  }

  signOutSilently(): Promise<void> {
    return signOut(this.auth);
  }
}
