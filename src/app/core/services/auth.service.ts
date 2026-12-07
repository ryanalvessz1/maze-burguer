import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, Perfil, Usuario } from '../models';

const TOKEN_KEY = 'comanda.token';
const USER_KEY = 'comanda.usuario';
const EXP_KEY = 'comanda.expira';

/**
 * Autenticacao: guarda o JWT no localStorage e expoe o usuario logado.
 * O interceptor (auth.interceptor.ts) le o token daqui para colocar no header.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = `${environment.apiUrl}/auth`;

  /** Usuario logado (signal: a interface atualiza sozinha quando muda). */
  readonly usuario = signal<Usuario | null>(this.lerUsuario());
  readonly logado = computed(() => this.usuario() !== null);
  readonly perfil = computed(() => this.usuario()?.perfil ?? null);
  readonly isCliente = computed(() => this.perfil() === 'CLIENTE');
  readonly isEquipe = computed(() => !!this.perfil() && this.perfil() !== 'CLIENTE');

  constructor(private http: HttpClient, private router: Router) {}

  login(email: string, senha: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.api}/login`, { email, senha }).pipe(tap(r => this.salvar(r)));
  }

  register(dados: { nome: string; email: string; senha: string; telefone: string; endereco: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.api}/register`, dados).pipe(tap(r => this.salvar(r)));
  }

  me(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.api}/me`).pipe(tap(u => this.atualizarUsuario(u)));
  }

  atualizarPerfil(dados: { nome: string; telefone?: string; endereco?: string }): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.api}/me`, dados).pipe(tap(u => this.atualizarUsuario(u)));
  }

  logout(redirecionar = true): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(EXP_KEY);
    this.usuario.set(null);
    if (redirecionar) this.router.navigate(['/']);
  }

  /** Token valido (existe e nao expirou). */
  get token(): string | null {
    const token = localStorage.getItem(TOKEN_KEY);
    const expira = localStorage.getItem(EXP_KEY);
    if (!token || !expira) return null;
    if (new Date(expira).getTime() <= Date.now()) {
      this.logout(false);
      return null;
    }
    return token;
  }

  temPerfil(...perfis: Perfil[]): boolean {
    const p = this.perfil();
    return !!p && perfis.includes(p);
  }

  /** Rota inicial de cada perfil apos o login. */
  rotaInicial(): string {
    switch (this.perfil()) {
      case 'CLIENTE': return '/cardapio';
      case 'COZINHEIRO': return '/admin/cozinha';
      case null: return '/';
      default: return '/admin/dashboard';
    }
  }

  private salvar(r: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, r.token);
    localStorage.setItem(EXP_KEY, r.expiraEm);
    this.atualizarUsuario(r.usuario);
  }

  private atualizarUsuario(u: Usuario): void {
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    this.usuario.set(u);
  }

  private lerUsuario(): Usuario | null {
    const json = localStorage.getItem(USER_KEY);
    const expira = localStorage.getItem(EXP_KEY);
    if (!json || !expira || new Date(expira).getTime() <= Date.now()) return null;
    try { return JSON.parse(json) as Usuario; } catch { return null; }
  }
}
