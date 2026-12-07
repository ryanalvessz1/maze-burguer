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
@RequestMapping("/api/admin/usuarios")
@PreAuthorize(Perfis.ADMIN)
@Tag(name = "Usuarios", description = "Somente ADMIN")
public class UsuarioController {

    private final UsuarioService service;

    public UsuarioController(UsuarioService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista usuarios internos (ou filtre por perfil, inclusive CLIENTE)")
    public Page<UsuarioDTO.Response> listar(@RequestParam(required = false) Perfil perfil,
                                            @RequestParam(required = false) String nome,
                                            @RequestParam(required = false) StatusRegistro status,
                                            @ParameterObject @PageableDefault(size = 20, sort = "nome") Pageable pageable) {
        return service.listar(perfil, nome, status, pageable);
    }

    @GetMapping("/{id}")
    public UsuarioDTO.Response buscar(@PathVariable Long id) {
        return service.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioDTO.Response criar(@Valid @RequestBody UsuarioDTO.CriarRequest req) {
        return service.criar(req);
    }

    @PutMapping("/{id}")
    public UsuarioDTO.Response atualizar(@PathVariable Long id, @Valid @RequestBody UsuarioDTO.AtualizarRequest req,
                                         @AuthenticationPrincipal UsuarioLogado logado) {
        return service.atualizar(id, req, logado);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desativa o usuario (exclusao logica)")
    public void desativar(@PathVariable Long id, @AuthenticationPrincipal UsuarioLogado logado) {
        service.desativar(id, logado);
    }
}
