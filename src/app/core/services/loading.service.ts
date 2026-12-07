import { Injectable, computed, signal } from '@angular/core';

/** Contador de requisicoes em andamento: mostra a barra de loading no topo (RNF10). */
@Injectable({ providedIn: 'root' })
export class LoadingService {
  private pendentes = signal(0);
  readonly carregando = computed(() => this.pendentes() > 0);

  iniciar(): void { this.pendentes.update(n => n + 1); }
  terminar(): void { this.pendentes.update(n => Math.max(0, n - 1)); }
}
