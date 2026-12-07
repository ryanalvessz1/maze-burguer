package br.unasp.comanda.dto;

import br.unasp.comanda.entity.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class CompraDTO {
    private CompraDTO() {}

    public record Request(
            @NotNull(message = "Informe o fornecedor") Long fornecedorId,
            @Size(max = 500) String observacoes,
            @NotEmpty(message = "Adicione pelo menos 1 item") List<@Valid ItemRequest> itens) {}

    /** precoUnitario opcional: se nao vier, usa o preco do catalogo do fornecedor. */
    public record ItemRequest(
            @NotNull(message = "Informe o ingrediente") Long ingredienteId,
            @NotNull(message = "Informe a quantidade") @DecimalMin(value = "0.001", message = "A quantidade deve ser maior que zero") BigDecimal quantidade,
            @DecimalMin(value = "0.0001", message = "O preco deve ser maior que zero") BigDecimal precoUnitario) {}

    public record ReceberRequest(@Size(max = 40) String lote, LocalDate validade) {}

    public record ItemResponse(Long id, Long ingredienteId, String ingredienteNome, Unidade unidade,
                               BigDecimal quantidade, BigDecimal precoUnitario, BigDecimal subtotal) {}

    public record Response(Long id, Long fornecedorId, String fornecedorNome, StatusCompra status, BigDecimal valorTotal,
                           String observacoes, String usuarioNome, LocalDateTime createdAt, LocalDateTime recebidoAt,
                           List<ItemResponse> itens) {
        public static Response de(PedidoCompra c) {
            return new Response(c.getId(), c.getFornecedor().getId(), c.getFornecedor().getRazaoSocial(), c.getStatus(),
                    c.getValorTotal(), c.getObservacoes(), c.getUsuario().getNome(), c.getCreatedAt(), c.getRecebidoAt(),
                    c.getItens().stream().map(i -> new ItemResponse(i.getId(), i.getIngrediente().getId(),
                            i.getIngrediente().getNome(), i.getIngrediente().getUnidadePadrao(), i.getQuantidade(),
                            i.getPrecoUnitario(), i.getSubtotal())).toList());
        }
    }
}
