package br.unasp.comanda.controller;

import br.unasp.comanda.dto.*;
import br.unasp.comanda.entity.*;
import br.unasp.comanda.security.UsuarioLogado;
import br.unasp.comanda.service.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Autenticacao", description = "Login e cadastro (publicos) e perfil do usuario logado")
public class AuthController {

    private final AuthService service;

    public AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/login")
    @Operation(summary = "Login (todos os perfis). Retorna o JWT")
    public AuthDTO.AuthResponse login(@Valid @RequestBody AuthDTO.LoginRequest req) {
        return service.login(req);
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastro publico de CLIENTE. Retorna o JWT ja logado")
    public AuthDTO.AuthResponse register(@Valid @RequestBody AuthDTO.RegisterRequest req) {
        return service.registrar(req);
    }

    @GetMapping("/me")
    @Operation(summary = "Dados do usuario logado")
    public UsuarioDTO.Response me(@AuthenticationPrincipal UsuarioLogado logado) {
        return service.me(logado.id());
    }

    @PutMapping("/me")
    @Operation(summary = "Atualiza nome, telefone e endereco do usuario logado")
    public UsuarioDTO.Response atualizarMe(@AuthenticationPrincipal UsuarioLogado logado,
                                           @Valid @RequestBody AuthDTO.AtualizarPerfilRequest req) {
        return service.atualizarPerfil(logado.id(), req);
    }
}
