import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../core/services/api.service';
import {
  CanalPedido, Categoria, Compra, CompraItem, Cotacao, FichaItem, FichaTecnica, Fornecedor, FornecedorProduto,
  Ingrediente, MotivoMovimentacao, Movimentacao, Page, Pedido, Perfil, Prato, PrecoHistorico, Resumo, Saldo,
  StatusCompra, StatusPedido, StatusPrato, StatusRegistro, TipoMovimentacao, TopPrato, Unidade, Usuario, VendaDia,
} from '../core/models';

/** Todas as chamadas do painel administrativo (/api/admin/...). */
@Injectable({ providedIn: 'root' })
export class AdminService {
  constructor(private api: ApiService) {}

  // ================================================================ pedidos (cozinha)
  pedidos(f: { status?: StatusPedido | null; canal?: CanalPedido | null; dataInicio?: string | null; dataFim?: string | null;
               page?: number; size?: number }, silencioso = false): Observable<Page<Pedido>> {
    return this.api.get('/admin/pedidos', { ...f, sort: 'createdAt,desc' }, silencioso);
  }
  /** Fila da cozinha: pedidos de um status, do mais antigo para o mais novo. */
  fila(status: StatusPedido, silencioso = false): Observable<Page<Pedido>> {
    return this.api.get('/admin/pedidos', { status, size: 50, sort: 'createdAt,asc' }, silencioso);
  }
  pedido(id: number): Observable<Pedido> { return this.api.get(`/admin/pedidos/${id}`); }
  mudarStatus(id: number, status: StatusPedido): Observable<Pedido> { return this.api.patch(`/admin/pedidos/${id}/status`, { status }); }
  cancelarPedido(id: number, motivo: string): Observable<Pedido> { return this.api.patch(`/admin/pedidos/${id}/cancelar`, { motivo }); }

  // ================================================================ categorias
  categorias(page = 0, size = 20): Observable<Page<Categoria>> { return this.api.get('/admin/categorias', { page, size, sort: 'ordem' }); }
  salvarCategoria(c: Partial<Categoria>): Observable<Categoria> {
    return c.id ? this.api.put(`/admin/categorias/${c.id}`, c) : this.api.post('/admin/categorias', c);
  }
  desativarCategoria(id: number): Observable<void> { return this.api.delete(`/admin/categorias/${id}`); }

  // ================================================================ pratos e ficha tecnica
  pratos(f: { nome?: string; categoriaId?: number | null; status?: StatusPrato | null; page?: number }): Observable<Page<Prato>> {
    return this.api.get('/admin/pratos', { ...f, size: 20, sort: 'nome' });
  }
  prato(id: number): Observable<Prato> { return this.api.get(`/admin/pratos/${id}`); }
  salvarPrato(id: number | null, p: unknown): Observable<Prato> {
    return id ? this.api.put(`/admin/pratos/${id}`, p) : this.api.post('/admin/pratos', p);
  }
  desativarPrato(id: number): Observable<void> { return this.api.delete(`/admin/pratos/${id}`); }
  ficha(pratoId: number): Observable<FichaTecnica> { return this.api.get(`/admin/pratos/${pratoId}/ficha`); }
  salvarFicha(pratoId: number, ficha: { rendimento: number; modoPreparo?: string; itens: FichaItem[] }, existe: boolean): Observable<FichaTecnica> {
    return existe ? this.api.put(`/admin/pratos/${pratoId}/ficha`, ficha) : this.api.post(`/admin/pratos/${pratoId}/ficha`, ficha);
  }
  /** Custo em tempo real: o Service do back calcula sem salvar (RF-012). */
  simularFicha(precoVenda: number, ficha: { rendimento: number; itens: FichaItem[] }): Observable<FichaTecnica> {
    return this.api.post(`/admin/pratos/simular-custo?precoVenda=${precoVenda}`, ficha);
  }

  // ================================================================ ingredientes e estoque
  ingredientes(f: { nome?: string; status?: StatusRegistro | null; page?: number; size?: number }): Observable<Page<Ingrediente>> {
    return this.api.get('/admin/ingredientes', { size: 20, ...f, sort: 'nome' });
  }
  /** Lista curta de ingredientes ativos para selects. */
  ingredientesAtivos(): Observable<Page<Ingrediente>> {
    return this.api.get('/admin/ingredientes', { status: 'ATIVO', size: 100, sort: 'nome' });
  }
  salvarIngrediente(i: Partial<Ingrediente>): Observable<Ingrediente> {
    return i.id ? this.api.put(`/admin/ingredientes/${i.id}`, i) : this.api.post('/admin/ingredientes', i);
  }
  desativarIngrediente(id: number): Observable<void> { return this.api.delete(`/admin/ingredientes/${id}`); }

  saldo(nome = '', page = 0): Observable<Page<Saldo>> { return this.api.get('/admin/estoque/saldo', { nome, page, size: 20, sort: 'nome' }); }
  alertas(page = 0, size = 20, silencioso = false): Observable<Page<Saldo>> {
    return this.api.get('/admin/estoque/alertas', { page, size }, silencioso);
  }
  movimentacoes(f: { ingredienteId?: number | null; tipo?: TipoMovimentacao | null; motivo?: MotivoMovimentacao | null; page?: number }): Observable<Page<Movimentacao>> {
    return this.api.get('/admin/estoque/movimentacoes', { ...f, size: 20, sort: 'createdAt,desc' });
  }
  registrarMovimentacao(m: unknown): Observable<Movimentacao> { return this.api.post('/admin/estoque/movimentacao', m); }

  // ================================================================ fornecedores, cotacao e compras
  fornecedores(f: { busca?: string; status?: StatusRegistro | null; page?: number; size?: number }): Observable<Page<Fornecedor>> {
    return this.api.get('/admin/fornecedores', { size: 20, ...f, sort: 'razaoSocial' });
  }
  fornecedor(id: number): Observable<Fornecedor> { return this.api.get(`/admin/fornecedores/${id}`); }
  salvarFornecedor(f: Partial<Fornecedor>): Observable<Fornecedor> {
    return f.id ? this.api.put(`/admin/fornecedores/${f.id}`, f) : this.api.post('/admin/fornecedores', f);
  }
  desativarFornecedor(id: number): Observable<void> { return this.api.delete(`/admin/fornecedores/${id}`); }
  catalogo(fornecedorId: number): Observable<Page<FornecedorProduto>> {
    return this.api.get(`/admin/fornecedores/${fornecedorId}/produtos`, { size: 100 });
  }
  salvarProduto(fornecedorId: number, p: { ingredienteId: number; preco: number; unidadeVenda: Unidade }): Observable<FornecedorProduto> {
    return this.api.post(`/admin/fornecedores/${fornecedorId}/produtos`, p);
  }
  removerProduto(fornecedorId: number, produtoId: number): Observable<void> {
    return this.api.delete(`/admin/fornecedores/${fornecedorId}/produtos/${produtoId}`);
  }
  cotacao(ingredienteId: number): Observable<Cotacao> { return this.api.get(`/admin/cotacao/${ingredienteId}`); }
  historicoPrecos(ingredienteId: number): Observable<PrecoHistorico[]> { return this.api.get(`/admin/cotacao/${ingredienteId}/historico`); }

  compras(f: { status?: StatusCompra | null; fornecedorId?: number | null; page?: number }): Observable<Page<Compra>> {
    return this.api.get('/admin/compras', { ...f, size: 20, sort: 'createdAt,desc' });
  }
  compra(id: number): Observable<Compra> { return this.api.get(`/admin/compras/${id}`); }
  salvarCompra(id: number | null, c: { fornecedorId: number; observacoes?: string; itens: CompraItem[] }): Observable<Compra> {
    return id ? this.api.put(`/admin/compras/${id}`, c) : this.api.post('/admin/compras', c);
  }
  enviarCompra(id: number): Observable<Compra> { return this.api.patch(`/admin/compras/${id}/enviar`); }
  receberCompra(id: number, dados: { lote?: string; validade?: string }): Observable<Compra> {
    return this.api.post(`/admin/compras/${id}/receber`, dados);
  }
  cancelarCompra(id: number): Observable<void> { return this.api.delete(`/admin/compras/${id}`); }

  // ================================================================ dashboard
  resumo(data?: string): Observable<Resumo> { return this.api.get('/admin/dashboard/resumo', { data }); }
  topPratos(inicio?: string, fim?: string): Observable<TopPrato[]> { return this.api.get('/admin/dashboard/top-pratos', { inicio, fim }); }
  vendas(inicio?: string, fim?: string): Observable<VendaDia[]> { return this.api.get('/admin/dashboard/vendas', { inicio, fim }); }

  // ================================================================ usuarios (ADMIN)
  usuarios(f: { nome?: string; perfil?: Perfil | null; page?: number }): Observable<Page<Usuario>> {
    return this.api.get('/admin/usuarios', { ...f, size: 20, sort: 'nome' });
  }
  salvarUsuario(id: number | null, u: unknown): Observable<Usuario> {
    return id ? this.api.put(`/admin/usuarios/${id}`, u) : this.api.post('/admin/usuarios', u);
  }
  desativarUsuario(id: number): Observable<void> { return this.api.delete(`/admin/usuarios/${id}`); }
}
