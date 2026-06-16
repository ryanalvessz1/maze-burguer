import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

export interface CepResponse {
  cep:        string;
  logradouro: string;
  bairro:     string;
  localidade: string;
  uf:         string;
  erro?:      boolean;
}

export interface FreteInfo {
  valor:     number;
  zona:      'Local' | 'Cidade' | 'Distante';
  descricao: string;
  icone:     string;
}

// ─────────────────────────────────────────────────────────────────
//  Tabela de zonas — pode ser substituída por configuração dinâmica
//  vinda do Firestore (StoreSettings.deliveryFee / neighborhoods).
// ─────────────────────────────────────────────────────────────────
const ZONA_LOCAL_FEE    = 5.99;   // mesmo bairro atendido pela loja
const ZONA_CIDADE_FEE   = 8.99;   // mesma cidade, bairro fora da área
const ZONA_DISTANTE_FEE = 15.00;  // cidade diferente

@Injectable({ providedIn: 'root' })
export class CepService {
  private http = inject(HttpClient);

  buscarCep(cep: string): Observable<CepResponse> {
    const cleaned = cep.replace(/\D/g, '');
    return this.http.get<CepResponse>(`https://viacep.com.br/ws/${cleaned}/json/`).pipe(
      map(res => {
        if (res.erro) throw new Error('CEP não encontrado');
        return res;
      }),
      catchError(() => throwError(() => new Error('CEP inválido ou não encontrado')))
    );
  }

  /**
   * Calcula o frete por zona de entrega.
   * @param bairroDestino  Bairro retornado pelo ViaCEP
   * @param cidadeDestino  Cidade retornada pelo ViaCEP
   * @param bairrosLoja    Lista de bairros atendidos (StoreSettings.neighborhoods)
   * @param cidadeLoja     Cidade base da loja (padrão: 'São Paulo')
   */
  calcularFrete(
    bairroDestino: string,
    cidadeDestino: string,
    bairrosLoja:   string[] = [],
    cidadeLoja:    string   = 'São Paulo'
  ): FreteInfo {
    const norm = (s: string) => s
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .trim();

    const bairroNorm  = norm(bairroDestino);
    const cidadeNorm  = norm(cidadeDestino);
    const cidadeLoNorm = norm(cidadeLoja);

    // Zona 1 — bairro atendido diretamente
    const isLocal = bairrosLoja.some(b => {
      const bn = norm(b);
      return bairroNorm.includes(bn) || bn.includes(bairroNorm);
    });

    if (isLocal) {
      return {
        valor:     ZONA_LOCAL_FEE,
        zona:      'Local',
        descricao: `Bairro atendido pela loja (${bairroDestino})`,
        icone:     '○'
      };
    }

    // Zona 2 — mesma cidade, bairro fora da cobertura direta
    if (cidadeNorm.includes(cidadeLoNorm) || cidadeLoNorm.includes(cidadeNorm)) {
      return {
        valor:     ZONA_CIDADE_FEE,
        zona:      'Cidade',
        descricao: `Entrega em ${cidadeDestino}`,
        icone:     '◎'
      };
    }

    // Zona 3 — cidade diferente
    return {
      valor:     ZONA_DISTANTE_FEE,
      zona:      'Distante',
      descricao: `Outra cidade — ${cidadeDestino}`,
      icone:     '▷'
    };
  }
}
