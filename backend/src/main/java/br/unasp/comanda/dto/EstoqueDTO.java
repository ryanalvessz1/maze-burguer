package br.unasp.comanda.dto;

import br.unasp.comanda.entity.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class EstoqueDTO {
    private EstoqueDTO() {}

    /** Saldo em tempo real (RF-031). */
    public record SaldoResponse(Long ingredienteId, String nome, String sku, Unidade unidade, BigDecimal saldo,
                                BigDecimal estoqueMinimo, boolean abaixoMinimo, BigDecimal custoUnitario,
                                BigDecimal valorEmEstoque) {}

    /**
     * Movimentacao manual (RF-028 / RF-030).
     * ENTRADA manual = ajuste (motivo AJUSTE). SAIDA manual = perda, com motivo obrigatorio:
     * DESPERDICIO, VENCIMENTO, QUEBRA ou USO_INTERNO.
     */
    public record MovimentacaoRequest(
            @NotNull(message = "Informe o ingrediente") Long ingredienteId,
            @NotNull(message = "Informe o tipo (ENTRADA ou SAIDA)") TipoMovimentacao tipo,
            @NotNull(message = "Informe a quantidade") @DecimalMin(value = "0.001", message = "A quantidade deve ser maior que zero") BigDecimal quantidade,
            @NotNull(message = "Informe o motivo") MotivoMovimentacao motivo,
            @Size(max = 40) String lote,
            LocalDate validade,
            @DecimalMin(value = "0", message = "O custo nao pode ser negativo") BigDecimal custoUnitario,
            @Size(max = 255) String observacao) {}

    public record MovimentacaoResponse(Long id, Long ingredienteId, String ingredienteNome, Unidade unidade,
                                       TipoMovimentacao tipo, MotivoMovimentacao motivo, BigDecimal quantidade,
                                       String lote, LocalDate validade, BigDecimal custoUnitario, String observacao,
                                       Long pedidoId, Long pedidoCompraId, String usuarioNome, LocalDateTime createdAt) {
        public static MovimentacaoResponse de(EstoqueMovimentacao m) {
            return new MovimentacaoResponse(m.getId(), m.getIngrediente().getId(), m.getIngrediente().getNome(),
                    m.getIngrediente().getUnidadePadrao(), m.getTipo(), m.getMotivo(), m.getQuantidade(), m.getLote(),
                    m.getValidade(), m.getCustoUnitario(), m.getObservacao(),
                    m.getPedido() != null ? m.getPedido().getId() : null,
                    m.getPedidoCompra() != null ? m.getPedidoCompra().getId() : null,
                    m.getUsuario() != null ? m.getUsuario().getNome() : null, m.getCreatedAt());
        }
    }
}
