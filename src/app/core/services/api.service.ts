import { Injectable } from '@angular/core';
import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SILENCIOSO } from '../interceptors/auth.interceptor';

type Params = Record<string, string | number | boolean | null | undefined>;

/** Base para todas as chamadas HTTP da API. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  readonly url = environment.apiUrl;

  constructor(private http: HttpClient) {}

  get<T>(path: string, params?: Params, silencioso = false): Observable<T> {
    return this.http.get<T>(this.url + path, { params: this.params(params), context: this.ctx(silencioso) });
  }
  post<T>(path: string, body: unknown = {}): Observable<T> {
    return this.http.post<T>(this.url + path, body);
  }
  put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<T>(this.url + path, body);
  }
  patch<T>(path: string, body: unknown = {}): Observable<T> {
    return this.http.patch<T>(this.url + path, body);
  }
  delete<T = void>(path: string): Observable<T> {
    return this.http.delete<T>(this.url + path);
  }

  /** Remove parametros vazios (null/undefined/'') antes de montar a query string. */
  private params(p?: Params): HttpParams {
    let hp = new HttpParams();
    Object.entries(p ?? {}).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') hp = hp.set(k, String(v));
    });
    return hp;
  }

  private ctx(silencioso: boolean): HttpContext {
    return new HttpContext().set(SILENCIOSO, silencioso);
  }
}

/** Extrai uma mensagem amigavel do erro padronizado da API (ErroResponse do Spring). */
export function mensagemErro(err: unknown, padrao = 'Nao foi possivel concluir a operacao'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Servidor indisponivel. Verifique sua conexao (o servidor pode estar acordando, tente em instantes).';
    const body = err.error;
    if (body?.campos) {
      return Object.values(body.campos as Record<string, string>).join(' | ');
    }
    if (body?.detalhes?.length) {
      return `${body.mensagem}: ${(body.detalhes as string[]).join('; ')}`;
    }
    if (body?.mensagem) return body.mensagem;
  }
  return padrao;
}
