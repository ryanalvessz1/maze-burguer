import { Injectable, computed, signal } from '@angular/core';
import { ItemCarrinho, PratoPublico } from '../models';

const CART_KEY = 'comanda.carrinho';

/**
 * Carrinho de compras (RF-003). Fica salvo no localStorage do navegador,
 * entao o cliente pode montar o pedido sem estar logado.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  readonly itens = signal<ItemCarrinho[]>(this.ler());
  readonly quantidadeTotal = computed(() => this.itens().reduce((s, i) => s + i.quantidade, 0));
  readonly total = computed(() => this.itens().reduce((s, i) => s + i.precoUnitario * i.quantidade, 0));

  adicionar(prato: PratoPublico, quantidade: number, observacoes = ''): void {
    const obs = observacoes.trim();
    const lista = [...this.itens()];
    // mesmo prato com a mesma observacao: soma a quantidade
    const existente = lista.find(i => i.pratoId === prato.id && i.observacoes === obs);
    if (existente) {
      existente.quantidade = Math.min(50, existente.quantidade + quantidade);
    } else {
      lista.push({ pratoId: prato.id, nome: prato.nome, fotoUrl: prato.fotoUrl, precoUnitario: prato.precoVenda, quantidade, observacoes: obs });
    }
    this.salvar(lista);
  }

  alterarQuantidade(index: number, quantidade: number): void {
    if (quantidade < 1) return this.remover(index);
    const lista = [...this.itens()];
    lista[index] = { ...lista[index], quantidade: Math.min(50, quantidade) };
    this.salvar(lista);
  }

  alterarObservacao(index: number, observacoes: string): void {
    const lista = [...this.itens()];
    lista[index] = { ...lista[index], observacoes };
    this.salvar(lista);
  }

  remover(index: number): void {
    this.salvar(this.itens().filter((_, i) => i !== index));
  }

  limpar(): void {
    this.salvar([]);
  }

  private salvar(lista: ItemCarrinho[]): void {
    localStorage.setItem(CART_KEY, JSON.stringify(lista));
    this.itens.set(lista);
  }

  private ler(): ItemCarrinho[] {
    try { return JSON.parse(localStorage.getItem(CART_KEY) ?? '[]'); } catch { return []; }
  }
}
