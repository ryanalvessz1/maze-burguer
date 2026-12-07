package br.unasp.comanda.dto;

import br.unasp.comanda.entity.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class CategoriaDTO {
    private CategoriaDTO() {}

    public record Request(
            @NotBlank(message = "Informe o nome") @Size(max = 80) String nome,
            @Size(max = 255) String descricao,
            @Min(value = 0, message = "A ordem nao pode ser negativa") Integer ordem,
            StatusRegistro status) {}

    public record Response(Long id, String nome, String descricao, Integer ordem, StatusRegistro status, LocalDateTime createdAt) {
        public static Response de(Categoria c) {
            return new Response(c.getId(), c.getNome(), c.getDescricao(), c.getOrdem(), c.getStatus(), c.getCreatedAt());
        }
    }
}
