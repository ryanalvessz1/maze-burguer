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
@RequestMapping("/api/admin/categorias")
@PreAuthorize(Perfis.GESTAO)
@Tag(name = "Categorias")
public class CategoriaController {

    private final CategoriaService service;

    public CategoriaController(CategoriaService service) {
        this.service = service;
    }

    @GetMapping
    public Page<CategoriaDTO.Response> listar(@RequestParam(required = false) StatusRegistro status,
                                              @ParameterObject @PageableDefault(size = 20, sort = "ordem") Pageable pageable) {
        return service.listar(status, pageable);
    }

    @GetMapping("/{id}")
    public CategoriaDTO.Response buscar(@PathVariable Long id) {
        return service.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CategoriaDTO.Response criar(@Valid @RequestBody CategoriaDTO.Request req) {
        return service.criar(req);
    }

    @PutMapping("/{id}")
    public CategoriaDTO.Response atualizar(@PathVariable Long id, @Valid @RequestBody CategoriaDTO.Request req) {
        return service.atualizar(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desativa a categoria (exclusao logica)")
    public void desativar(@PathVariable Long id) {
        service.desativar(id);
    }
}
