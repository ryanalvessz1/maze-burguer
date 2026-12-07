package br.unasp.comanda.security;

import br.unasp.comanda.entity.Perfil;

/** Dados do usuario autenticado, disponiveis nos controllers via @AuthenticationPrincipal. */
public record UsuarioLogado(Long id, String email, String nome, Perfil perfil) {

    public boolean isGestor() {
        return perfil == Perfil.ADMIN || perfil == Perfil.GERENTE;
    }
}
