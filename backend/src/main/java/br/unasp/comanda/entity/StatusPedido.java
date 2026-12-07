package br.unasp.comanda.entity;

/**
 * Ciclo de vida do pedido (RF-016):
 * RECEBIDO > CONFIRMADO > EM_PREPARO > PRONTO > SAIU_ENTREGA > FINALIZADO. Tambem CANCELADO.
 */
public enum StatusPedido {
    RECEBIDO, CONFIRMADO, EM_PREPARO, PRONTO, SAIU_ENTREGA, FINALIZADO, CANCELADO;

    /** Proximo status valido no fluxo normal (null se nao houver). */
    public StatusPedido proximo() {
        return switch (this) {
            case RECEBIDO -> CONFIRMADO;
            case CONFIRMADO -> EM_PREPARO;
            case EM_PREPARO -> PRONTO;
            case PRONTO -> SAIU_ENTREGA;
            case SAIU_ENTREGA -> FINALIZADO;
            default -> null;
        };
    }

    public boolean isFinal() {
        return this == FINALIZADO || this == CANCELADO;
    }
}
