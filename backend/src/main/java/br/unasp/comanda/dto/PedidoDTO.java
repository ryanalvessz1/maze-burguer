package br.unasp.comanda.dto;

import br.unasp.comanda.entity.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class PedidoDTO {
    private PedidoDTO() {}

    /** Carrinho -> pedido (RF-006). Pagamento simulado. */
    public record CriarRequest(
            @NotEmpty(message = "O carrinho esta vazio") List<@Valid ItemRequest> itens,
            @NotBlank(message = "Informe o endereco de entrega") @Size(max = 255) String enderecoEntrega,
            @NotBlank(message = "Informe a forma de pagamento") @Pattern(regexp = "PIX|CREDITO|DEBITO|DINHEIRO",
                    message = "Forma de pagamento deve ser PIX, CREDITO, DEBITO ou DINHEIRO") String formaPagamento,
            @Size(max = 500) String observacoes,
            CanalPedido canal) {}

    public record ItemRequest(
            @NotNull(message = "Informe o prato") Long pratoId,
            @NotNull(message = "Informe a quantidade") @Min(value = 1, message = "Quantidade minima: 1") @Max(value = 50, message = "Quantidade maxima: 50") Integer quantidade,
            @Size(max = 255) String observacoes) {}

    public record StatusRequest(@NotNull(message = "Informe o novo status") StatusPedido status) {}

    /** RF-018: motivo obrigatorio no cancelamento. */
    public record CancelarRequest(@NotBlank(message = "Informe o motivo do cancelamento") @Size(max = 500) String motivo) {}

    public record ClienteResumo(Long id, String nome, String email, String telefone) {}

    public record ItemResponse(Long id, Long pratoId, String pratoNome, String fotoUrl, Integer quantidade,
                               BigDecimal precoUnitario, BigDecimal subtotal, String observacoes) {}

    public record HistoricoResponse(StatusPedido status, String usuarioNome, LocalDateTime data) {}

    public record Response(Long id, StatusPedido status, CanalPedido canal, BigDecimal valorTotal, String formaPagamento,
                           Boolean pago, String enderecoEntrega, String observacoes, String motivoCancelamento,
                           LocalDateTime createdAt, LocalDateTime updatedAt, ClienteResumo cliente,
                           List<ItemResponse> itens, List<HistoricoResponse> historico) {
        public static Response de(Pedido p) {
            Usuario c = p.getCliente();
            return new Response(p.getId(), p.getStatus(), p.getCanal(), p.getValorTotal(), p.getFormaPagamento(),
                    p.getPago(), p.getEnderecoEntrega(), p.getObservacoes(), p.getMotivoCancelamento(),
                    p.getCreatedAt(), p.getUpdatedAt(),
                    new ClienteResumo(c.getId(), c.getNome(), c.getEmail(), c.getTelefone()),
                    p.getItens().stream().map(i -> new ItemResponse(i.getId(), i.getPrato().getId(), i.getPrato().getNome(),
                            i.getPrato().getFotoUrl(), i.getQuantidade(), i.getPrecoUnitario(),
                            i.getPrecoUnitario().multiply(BigDecimal.valueOf(i.getQuantidade())), i.getObservacoes())).toList(),
                    p.getHistorico().stream().map(h -> new HistoricoResponse(h.getStatus(),
                            h.getUsuario() != null ? h.getUsuario().getNome() : null, h.getCreatedAt())).toList());
        }
    }

    /** GET /api/pedidos/{id}/status: so o necessario para a timeline (RF-007). */
    public record StatusResponse(Long id, StatusPedido status, LocalDateTime updatedAt, String motivoCancelamento,
                                 List<HistoricoResponse> historico) {}
}
