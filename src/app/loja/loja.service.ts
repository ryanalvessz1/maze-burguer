import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../core/services/api.service';
import { Categoria, ItemCarrinho, Page, Pedido, PratoPublico } from '../core/models';

/** Chamadas da area do cliente: cardapio publico e pedidos. */
@Injectable({ providedIn: 'root' })
export class LojaService {
  constructor(private api: ApiService) {}

  // ---------- publico (sem login) ----------
  categorias(): Observable<Page<Categoria>> {
    return this.api.get('/cardapio/categorias', { size: 50 });
  }

  cardapio(categoriaId?: number | null): Observable<Page<PratoPublico>> {
    return this.api.get('/cardapio', { categoriaId, size: 100 });
  }

  prato(id: number): Observable<PratoPublico> {
    return this.api.get(`/cardapio/${id}`);
  }

  // ---------- cliente logado ----------
  criarPedido(itens: ItemCarrinho[], enderecoEntrega: string, formaPagamento: string, observacoes: string): Observable<Pedido> {
    return this.api.post('/pedidos', {
      itens: itens.map(i => ({ pratoId: i.pratoId, quantidade: i.quantidade, observacoes: i.observacoes || null })),
      enderecoEntrega, formaPagamento, observacoes: observacoes || null, canal: 'SITE',
    });
  }

  meusPedidos(page = 0): Observable<Page<Pedido>> {
    return this.api.get('/pedidos/meus', { page, size: 10 });
  }

  pedido(id: number, silencioso = false): Observable<Pedido> {
    return this.api.get(`/pedidos/${id}`, undefined, silencioso);
  }

  cancelar(id: number, motivo: string): Observable<Pedido> {
    return this.api.patch(`/pedidos/${id}/cancelar`, { motivo });
  }
}
