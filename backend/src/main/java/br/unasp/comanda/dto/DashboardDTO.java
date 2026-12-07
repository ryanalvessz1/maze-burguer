package br.unasp.comanda.dto;

import br.unasp.comanda.entity.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class DashboardDTO {
    private DashboardDTO() {}

    /** KPIs do dia (RF-034). */
    public record ResumoResponse(LocalDate data, BigDecimal faturamento, long totalPedidos, BigDecimal ticketMedio,
                                 BigDecimal foodCostMedio, long pedidosEmAndamento, long alertasEstoque) {}

    /** Top pratos (RF-035). */
    public record TopPratoResponse(Long pratoId, String nome, long quantidade, BigDecimal faturamento) {}

    /** Vendas por dia (RF-037). */
    public record VendaDiaResponse(LocalDate data, BigDecimal faturamento, long pedidos, BigDecimal ticketMedio) {}
}
