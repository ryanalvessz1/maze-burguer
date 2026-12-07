package br.unasp.comanda.exception;

import java.util.List;

/** Gera HTTP 422: a requisicao e valida, mas fere uma regra de negocio. */
public class RegraNegocioException extends RuntimeException {
    private final List<String> detalhes;

    public RegraNegocioException(String mensagem) {
        this(mensagem, List.of());
    }

    public RegraNegocioException(String mensagem, List<String> detalhes) {
        super(mensagem);
        this.detalhes = detalhes;
    }

    public List<String> getDetalhes() {
        return detalhes;
    }
}
