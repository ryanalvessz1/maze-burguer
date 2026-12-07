import { CorFoodCost, Perfil, PROXIMO_STATUS, Pedido, StatusPedido } from '../core/models';

/** Data de hoje no formato do input date (yyyy-MM-dd), no fuso local. */
export function hojeIso(): string {
  return isoDiasAtras(0);
}

export function isoDiasAtras(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

/** Mesma regra do back-end (RF-013): verde <= 30%, amarelo ate 35%, vermelho acima. */
export function corFoodCost(fc: number | null | undefined): CorFoodCost | '' {
  if (fc === null || fc === undefined) return '';
  if (fc <= 30) return 'VERDE';
  if (fc <= 35) return 'AMARELO';
  return 'VERMELHO';
}

/** Formata CNPJ: 11222333000181 -> 11.222.333/0001-81 */
export function formatarCnpj(cnpj: string): string {
  const d = (cnpj ?? '').replace(/\D/g, '');
  return d.length === 14 ? d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : cnpj;
}

// ---------------------------------------------------------------- regras de botoes dos pedidos
// (espelham as regras do PedidoService no back-end; o back e quem garante de verdade)

const ACAO_AVANCAR: Partial<Record<StatusPedido, string>> = {
  RECEBIDO: 'Confirmar pedido', CONFIRMADO: 'Iniciar preparo', EM_PREPARO: 'Marcar pronto',
  PRONTO: 'Saiu p/ entrega', SAIU_ENTREGA: 'Finalizar',
};

export function rotuloAvancar(status: StatusPedido): string {
  return ACAO_AVANCAR[status] ?? '';
}

/** Cozinheiro so move CONFIRMADO > EM_PREPARO > PRONTO. Admin/gerente movem tudo. */
export function podeAvancar(p: Pedido, perfil: Perfil | null): boolean {
  const proximo = PROXIMO_STATUS[p.status];
  if (!proximo || !perfil) return false;
  if (perfil === 'COZINHEIRO') return proximo === 'EM_PREPARO' || proximo === 'PRONTO';
  return true;
}

/** RN04: antes de EM_PREPARO qualquer um cancela; depois so GERENTE ou ADMIN. */
export function podeCancelar(p: Pedido, perfil: Perfil | null): boolean {
  if (['FINALIZADO', 'CANCELADO'].includes(p.status) || !perfil) return false;
  const antesDoPreparo = p.status === 'RECEBIDO' || p.status === 'CONFIRMADO';
  return antesDoPreparo || perfil === 'ADMIN' || perfil === 'GERENTE';
}
