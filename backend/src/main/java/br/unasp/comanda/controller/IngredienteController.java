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
@RequestMapping("/api/admin/ingredientes")
@PreAuthorize(Perfis.GESTAO)
@Tag(name = "Ingredientes")
public class IngredienteController {

    private final IngredienteService service;

    public IngredienteController(IngredienteService service) {
        this.service = service;
    }

    @GetMapping
    public Page<IngredienteDTO.Response> listar(@RequestParam(required = false) String nome,
                                                @RequestParam(required = false) StatusRegistro status,
                                                @ParameterObject @PageableDefault(size = 20, sort = "nome") Pageable pageable) {
        return service.listar(nome, status, pageable);
    }

    @GetMapping("/{id}")
    public IngredienteDTO.Response buscar(@PathVariable Long id) {
        return service.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public IngredienteDTO.Response criar(@Valid @RequestBody IngredienteDTO.Request req) {
        return service.criar(req);
    }

    @PutMapping("/{id}")
    public IngredienteDTO.Response atualizar(@PathVariable Long id, @Valid @RequestBody IngredienteDTO.Request req) {
        return service.atualizar(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void desativar(@PathVariable Long id) {
        service.desativar(id);
    }
}
