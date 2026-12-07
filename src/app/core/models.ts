// =====================================================================
// Tipos que espelham os DTOs da API Spring Boot.
// =====================================================================

export type Perfil = 'ADMIN' | 'GERENTE' | 'COZINHEIRO' | 'CLIENTE';
export type StatusRegistro = 'ATIVO' | 'INATIVO';
export type StatusPrato = 'ATIVO' | 'INATIVO' | 'PAUSADO';
export type Unidade = 'G' | 'KG' | 'ML' | 'L' | 'UN';
export type StatusPedido = 'RECEBIDO' | 'CONFIRMADO' | 'EM_PREPARO' | 'PRONTO' | 'SAIU_ENTREGA' | 'FINALIZADO' | 'CANCELADO';
export type CanalPedido = 'SITE' | 'TELEFONE' | 'APP';
export type StatusCompra = 'RASCUNHO' | 'ENVIADO' | 'RECEBIDO' | 'CANCELADO';
export type TipoMovimentacao = 'ENTRADA' | 'SAIDA' | 'ESTORNO';
export type MotivoMovimentacao = 'COMPRA' | 'VENDA' | 'DESPERDICIO' | 'VENCIMENTO' | 'QUEBRA' | 'USO_INTERNO' | 'AJUSTE' | 'ESTORNO';
export type CorFoodCost = 'VERDE' | 'AMARELO' | 'VERMELHO';

/** Formato de pagina devolvido pelo Spring (RNF08). */
export interface Page<T> {
  content: T[];
  page: { size: number; number: number; totalElements: number; totalPages: number };
}

export interface ErroApi {
  status: number;
  mensagem: string;
  campos?: Record<string, string>;
  detalhes?: string[];
}

// ---------- auth / usuarios ----------
export interface Usuario {
  id: number; nome: string; email: string; perfil: Perfil;
  telefone?: string; endereco?: string; status: StatusRegistro; createdAt: string;
}
export interface AuthResponse { token: string; tipo: string; expiraEm: string; usuario: Usuario; }

// ---------- cardapio ----------
export interface Categoria { id: number; nome: string; descricao?: string; ordem: number; status: StatusRegistro; }

export interface PratoPublico {
  id: number; nome: string; descricao?: string; fotoUrl?: string; precoVenda: number;
  tempoPreparoMin: number; categoriaId: number; categoriaNome: string;
}

export interface Prato extends PratoPublico {
  status: StatusPrato; temFichaTecnica: boolean;
  custo: number | null; foodCost: number | null; foodCostCor: CorFoodCost | null; createdAt: string;
}

export interface FichaItem {
  id?: number; ingredienteId: number; ingredienteNome?: string; quantidade: number; unidade: Unidade;
  fatorCorrecao: number; custoUnitario?: number; unidadeCusto?: Unidade; custo?: number;
}

export interface FichaTecnica {
  id?: number; pratoId: number; pratoNome: string; precoVenda: number; rendimento: number; modoPreparo?: string;
  itens: FichaItem[]; custoTotal: number; custoPorcao: number; foodCost: number; foodCostCor: CorFoodCost; alerta?: string;
}

// ---------- estoque ----------
export interface Ingrediente {
  id: number; nome: string; sku: string; unidadePadrao: Unidade; estoqueMinimo: number; custoUnitario: number;
  status: StatusRegistro; saldo: number; abaixoMinimo: boolean;
}

export interface Saldo {
  ingredienteId: number; nome: string; sku: string; unidade: Unidade; saldo: number; estoqueMinimo: number;
  abaixoMinimo: boolean; custoUnitario: number; valorEmEstoque: number;
}

export interface Movimentacao {
  id: number; ingredienteId: number; ingredienteNome: string; unidade: Unidade; tipo: TipoMovimentacao;
  motivo: MotivoMovimentacao; quantidade: number; lote?: string; validade?: string; custoUnitario?: number;
  observacao?: string; pedidoId?: number; pedidoCompraId?: number; usuarioNome?: string; createdAt: string;
}

// ---------- fornecedores / compras ----------
export interface Fornecedor {
  id: number; razaoSocial: string; cnpj: string; telefone?: string; email?: string; categorias?: string; status: StatusRegistro;
}

export interface FornecedorProduto {
  id: number; fornecedorId: number; fornecedorNome: string; ingredienteId: number; ingredienteNome: string;
  unidadePadrao: Unidade; preco: number; unidadeVenda: Unidade; status: StatusRegistro;
}

export interface Oferta {
  fornecedorId: number; fornecedorNome: string; preco: number; unidadeVenda: Unidade;
  precoNaUnidadePadrao: number; diferencaPercentual: number; melhorPreco: boolean;
}
export interface Cotacao { ingredienteId: number; ingredienteNome: string; unidadePadrao: Unidade; custoAtual: number; ofertas: Oferta[]; }
export interface PrecoHistorico { fornecedorId: number; fornecedorNome: string; preco: number; data: string; }

export interface CompraItem {
  id?: number; ingredienteId: number; ingredienteNome?: string; unidade?: Unidade;
  quantidade: number; precoUnitario?: number | null; subtotal?: number;
}
export interface Compra {
  id: number; fornecedorId: number; fornecedorNome: string; status: StatusCompra; valorTotal: number;
  observacoes?: string; usuarioNome: string; createdAt: string; recebidoAt?: string; itens: CompraItem[];
}

// ---------- pedidos ----------
export interface PedidoItem {
  id: number; pratoId: number; pratoNome: string; fotoUrl?: string; quantidade: number;
  precoUnitario: number; subtotal: number; observacoes?: string;
}
export interface HistoricoStatus { status: StatusPedido; usuarioNome?: string; data: string; }
export interface Pedido {
  id: number; status: StatusPedido; canal: CanalPedido; valorTotal: number; formaPagamento: string; pago: boolean;
  enderecoEntrega: string; observacoes?: string; motivoCancelamento?: string; createdAt: string; updatedAt: string;
  cliente: { id: number; nome: string; email: string; telefone?: string };
  itens: PedidoItem[]; historico: HistoricoStatus[];
}

// ---------- dashboard ----------
export interface Resumo {
  data: string; faturamento: number; totalPedidos: number; ticketMedio: number; foodCostMedio: number;
  pedidosEmAndamento: number; alertasEstoque: number;
}
export interface TopPrato { pratoId: number; nome: string; quantidade: number; faturamento: number; }
export interface VendaDia { data: string; faturamento: number; pedidos: number; ticketMedio: number; }

// ---------- carrinho (fica no navegador) ----------
export interface ItemCarrinho {
  pratoId: number; nome: string; fotoUrl?: string; precoUnitario: number; quantidade: number; observacoes: string;
}

// ---------- rotulos para a interface ----------
export const STATUS_PEDIDO_LABEL: Record<StatusPedido, string> = {
  RECEBIDO: 'Recebido', CONFIRMADO: 'Confirmado', EM_PREPARO: 'Em preparo', PRONTO: 'Pronto',
  SAIU_ENTREGA: 'Saiu p/ entrega', FINALIZADO: 'Finalizado', CANCELADO: 'Cancelado',
};

/** Linha do tempo do cliente (RF-007). */
export const ETAPAS_PEDIDO: StatusPedido[] = ['RECEBIDO', 'CONFIRMADO', 'EM_PREPARO', 'PRONTO', 'SAIU_ENTREGA'];

export const PROXIMO_STATUS: Partial<Record<StatusPedido, StatusPedido>> = {
  RECEBIDO: 'CONFIRMADO', CONFIRMADO: 'EM_PREPARO', EM_PREPARO: 'PRONTO', PRONTO: 'SAIU_ENTREGA', SAIU_ENTREGA: 'FINALIZADO',
};

export const UNIDADES: Unidade[] = ['G', 'KG', 'ML', 'L', 'UN'];
export const MOTIVOS_PERDA: MotivoMovimentacao[] = ['DESPERDICIO', 'VENCIMENTO', 'QUEBRA', 'USO_INTERNO'];
