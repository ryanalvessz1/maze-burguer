package br.unasp.comanda.exception;

/** Gera HTTP 403 quando a regra de negocio depende do perfil (ex: RN04). */
public class AcessoNegadoException extends RuntimeException {
    public AcessoNegadoException(String mensagem) {
        super(mensagem);
    }
}
