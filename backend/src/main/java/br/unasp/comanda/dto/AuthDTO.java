package br.unasp.comanda.dto;

import br.unasp.comanda.entity.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** DTOs de autenticacao e perfil do usuario. */
public final class AuthDTO {
    private AuthDTO() {}

    public record LoginRequest(
            @NotBlank(message = "Informe o email") @Email(message = "Email invalido") String email,
            @NotBlank(message = "Informe a senha") String senha) {}

    /** Cadastro publico: sempre cria perfil CLIENTE (RF-039). */
    public record RegisterRequest(
            @NotBlank(message = "Informe o nome") @Size(max = 120) String nome,
            @NotBlank(message = "Informe o email") @Email(message = "Email invalido") @Size(max = 160) String email,
            @NotBlank(message = "Informe a senha") @Size(min = 6, max = 72, message = "A senha deve ter entre 6 e 72 caracteres") String senha,
            @NotBlank(message = "Informe o telefone") @Size(max = 20) String telefone,
            @NotBlank(message = "Informe o endereco de entrega") @Size(max = 255) String endereco) {}

    public record AtualizarPerfilRequest(
            @NotBlank(message = "Informe o nome") @Size(max = 120) String nome,
            @Size(max = 20) String telefone,
            @Size(max = 255) String endereco) {}

    public record AuthResponse(String token, String tipo, LocalDateTime expiraEm, UsuarioDTO.Response usuario) {}
}
