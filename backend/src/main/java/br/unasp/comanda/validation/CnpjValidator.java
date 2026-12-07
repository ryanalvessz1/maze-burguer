package br.unasp.comanda.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

/**
 * Valida o CNPJ pelo algoritmo oficial dos digitos verificadores (RN07).
 * Aceita com ou sem mascara (11.222.333/0001-81 ou 11222333000181).
 */
public class CnpjValidator implements ConstraintValidator<CnpjValido, String> {

    private static final int[] PESOS_DV1 = {5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};
    private static final int[] PESOS_DV2 = {6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};

    @Override
    public boolean isValid(String valor, ConstraintValidatorContext ctx) {
        if (valor == null || valor.isBlank()) {
            return true; // obrigatoriedade fica com @NotBlank
        }
        return isValido(valor);
    }

    public static boolean isValido(String valor) {
        String cnpj = somenteDigitos(valor);
        if (cnpj.length() != 14 || cnpj.chars().distinct().count() == 1) {
            return false; // tamanho errado ou todos os digitos iguais (ex: 00000000000000)
        }
        int dv1 = calcularDigito(cnpj.substring(0, 12), PESOS_DV1);
        int dv2 = calcularDigito(cnpj.substring(0, 12) + dv1, PESOS_DV2);
        return cnpj.endsWith("" + dv1 + dv2);
    }

    private static int calcularDigito(String base, int[] pesos) {
        int soma = 0;
        for (int i = 0; i < base.length(); i++) {
            soma += Character.getNumericValue(base.charAt(i)) * pesos[i];
        }
        int resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }

    public static String somenteDigitos(String valor) {
        return valor == null ? "" : valor.replaceAll("[^0-9]", "");
    }
}
