package br.unasp.comanda.dto;

import br.unasp.comanda.entity.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** DTOs de usuario. Repare que NENHUM response tem senha (RNF01). */
public final class UsuarioDTO {
    private UsuarioDTO() {}

    public record Response(Long id, String nome, String email, Perfil perfil, String telefone,
                           String endereco, StatusRegistro status, LocalDateTime createdAt) {
        public static Response de(Usuario u) {
            return new Response(u.getId(), u.getNome(), u.getEmail(), u.getPerfil(), u.getTelefone(),
                    u.getEndereco(), u.getStatus(), u.getCreatedAt());
        }
    }

    /** Usuario interno criado pelo ADMIN (RF-041). Senha obrigatoria na criacao. */
    public record CriarRequest(
            @NotBlank(message = "Informe o nome") @Size(max = 120) String nome,
            @NotBlank(message = "Informe o email") @Email(message = "Email invalido") String email,
            @NotBlank(message = "Informe a senha") @Size(min = 6, max = 72, message = "A senha deve ter entre 6 e 72 caracteres") String senha,
            @NotNull(message = "Informe o perfil") Perfil perfil,
            @Size(max = 20) String telefone) {}

    /** Na edicao a senha e opcional: se vier vazia, mantem a atual. */
    public record AtualizarRequest(
            @NotBlank(message = "Informe o nome") @Size(max = 120) String nome,
            @NotBlank(message = "Informe o email") @Email(message = "Email invalido") String email,
            @Size(min = 6, max = 72, message = "A senha deve ter entre 6 e 72 caracteres") String senha,
            @NotNull(message = "Informe o perfil") Perfil perfil,
            @Size(max = 20) String telefone,
            StatusRegistro status) {}
}
