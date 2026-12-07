package br.unasp.comanda.dto;

import br.unasp.comanda.entity.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class FichaTecnicaDTO {
    private FichaTecnicaDTO() {}

    public record Request(
            @NotNull(message = "Informe o rendimento") @Min(value = 1, message = "O rendimento minimo e 1 porcao") Integer rendimento,
            String modoPreparo,
            @NotEmpty(message = "A ficha tecnica precisa de pelo menos 1 ingrediente") List<@Valid ItemRequest> itens) {}

    public record ItemRequest(
            @NotNull(message = "Informe o ingrediente") Long ingredienteId,
            @NotNull(message = "Informe a quantidade") @DecimalMin(value = "0.001", message = "A quantidade deve ser maior que zero") BigDecimal quantidade,
            @NotNull(message = "Informe a unidade") Unidade unidade,
            // RN08: fator de correcao >= 1.0
            @NotNull(message = "Informe o fator de correcao") @Min(value = 1, message = "O fator de correcao nao pode ser menor que 1.0") BigDecimal fatorCorrecao) {}

    public record ItemResponse(Long id, Long ingredienteId, String ingredienteNome, BigDecimal quantidade, Unidade unidade,
                               BigDecimal fatorCorrecao, BigDecimal custoUnitario, Unidade unidadeCusto, BigDecimal custo) {}

    /**
     * Ficha + custos. custoTotal = soma dos itens; custoPorcao = custoTotal / rendimento (RF-012);
     * foodCost = custoPorcao / precoVenda * 100 (RF-013). alerta preenchido se foodCost > 35% (RN02).
     */
    public record Response(Long id, Long pratoId, String pratoNome, BigDecimal precoVenda, Integer rendimento,
                           String modoPreparo, List<ItemResponse> itens, BigDecimal custoTotal, BigDecimal custoPorcao,
                           BigDecimal foodCost, String foodCostCor, String alerta) {}
}
