package br.unasp.comanda.entity;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Unidades de medida. G/KG sao massa, ML/L sao volume, UN e unidade.
 * O metodo converter permite que a ficha tecnica use "g" mesmo que o ingrediente seja comprado em "kg".
 */
public enum Unidade {
    G, KG, ML, L, UN;

    private String grupo() {
        return switch (this) {
            case G, KG -> "MASSA";
            case ML, L -> "VOLUME";
            case UN -> "UNIDADE";
        };
    }

    /** Fator para a unidade base do grupo (g, ml, un). */
    private BigDecimal fatorBase() {
        return (this == KG || this == L) ? BigDecimal.valueOf(1000) : BigDecimal.ONE;
    }

    public boolean compativelCom(Unidade outra) {
        return grupo().equals(outra.grupo());
    }

    /** Converte uma quantidade desta unidade para a unidade destino. Ex: 500 G -> 0.5 KG. */
    public BigDecimal converter(BigDecimal quantidade, Unidade destino) {
        if (!compativelCom(destino)) {
            throw new IllegalArgumentException("Unidade " + this + " nao pode ser convertida para " + destino);
        }
        return quantidade.multiply(fatorBase()).divide(destino.fatorBase(), 6, RoundingMode.HALF_UP);
    }
}
