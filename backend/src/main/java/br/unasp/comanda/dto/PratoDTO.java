package br.unasp.comanda.dto;

import br.unasp.comanda.entity.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class PratoDTO {
    private PratoDTO() {}

    public record Request(
            @NotNull(message = "Informe a categoria") Long categoriaId,
            @NotBlank(message = "Informe o nome") @Size(max = 120) String nome,
            String descricao,
            @Size(max = 500) String fotoUrl,
            @NotNull(message = "Informe o preco de venda") @DecimalMin(value = "0.01", message = "O preco deve ser maior que zero") BigDecimal precoVenda,
            @NotNull(message = "Informe o tempo de preparo") @Min(value = 1, message = "Tempo de preparo minimo: 1 minuto") Integer tempoPreparoMin,
            StatusPrato status) {}

    /** Resposta do painel admin: inclui custo e food cost calculados no Service. */
    public record Response(Long id, String nome, String descricao, String fotoUrl, BigDecimal precoVenda,
                           Integer tempoPreparoMin, StatusPrato status, Long categoriaId, String categoriaNome,
                           boolean temFichaTecnica, BigDecimal custo, BigDecimal foodCost, String foodCostCor,
                           LocalDateTime createdAt) {}

    /** Resposta do cardapio publico (sem custo, que e informacao interna). */
    public record PublicoResponse(Long id, String nome, String descricao, String fotoUrl, BigDecimal precoVenda,
                                  Integer tempoPreparoMin, Long categoriaId, String categoriaNome) {
        public static PublicoResponse de(Prato p) {
            return new PublicoResponse(p.getId(), p.getNome(), p.getDescricao(), p.getFotoUrl(), p.getPrecoVenda(),
                    p.getTempoPreparoMin(), p.getCategoria().getId(), p.getCategoria().getNome());
        }
    }
}
