package br.unasp.comanda.exception;

/** Gera HTTP 409 (ex: email ou CNPJ ja cadastrado). */
public class ConflitoException extends RuntimeException {
    public ConflitoException(String mensagem) {
        super(mensagem);
    }
}
