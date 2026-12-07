package br.unasp.comanda.controller;

/** Expressoes usadas no @PreAuthorize (RF-040). */
public final class Perfis {
    private Perfis() {}

    public static final String ADMIN = "hasRole('ADMIN')";
    public static final String GESTAO = "hasAnyRole('ADMIN','GERENTE')";
    public static final String EQUIPE = "hasAnyRole('ADMIN','GERENTE','COZINHEIRO')";
    public static final String CLIENTE = "hasRole('CLIENTE')";
}
