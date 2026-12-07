package br.unasp.comanda.dto;

import br.unasp.comanda.entity.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class IngredienteDTO {
    private IngredienteDTO() {}

    public record Request(
            @NotBlank(message = "Informe o nome") @Size(max = 120) String nome,
            @NotBlank(message = "Informe o SKU") @Size(max = 40) String sku,
            @NotNull(message = "Informe a unidade padrao") Unidade unidadePadrao,
            @NotNull(message = "Informe o estoque minimo") @DecimalMin(value = "0", message = "O estoque minimo nao pode ser negativo") BigDecimal estoqueMinimo,
            @NotNull(message = "Informe o custo unitario") @DecimalMin(value = "0", message = "O custo nao pode ser negativo") BigDecimal custoUnitario,
            StatusRegistro status) {}

    public record Response(Long id, String nome, String sku, Unidade unidadePadrao, BigDecimal estoqueMinimo,
                           BigDecimal custoUnitario, StatusRegistro status, BigDecimal saldo, boolean abaixoMinimo,
                           LocalDateTime createdAt) {}
}
