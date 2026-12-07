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
@RequestMapping("/api/cardapio")
@Tag(name = "Cardapio publico", description = "Nao exige login")
public class CardapioController {

    private final PratoService pratoService;
    private final CategoriaService categoriaService;

    public CardapioController(PratoService pratoService, CategoriaService categoriaService) {
        this.pratoService = pratoService;
        this.categoriaService = categoriaService;
    }

    @GetMapping
    @Operation(summary = "Lista pratos ATIVOS, com filtro opcional por categoria")
    public Page<PratoDTO.PublicoResponse> listar(@RequestParam(required = false) Long categoriaId,
                                                 @ParameterObject @PageableDefault(size = 50, sort = "nome") Pageable pageable) {
        return pratoService.cardapio(categoriaId, pageable);
    }

    @GetMapping("/categorias")
    @Operation(summary = "Categorias ativas (para o filtro do cardapio)")
    public Page<CategoriaDTO.Response> categorias(@ParameterObject @PageableDefault(size = 50, sort = "ordem") Pageable pageable) {
        return categoriaService.listar(StatusRegistro.ATIVO, pageable);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalhe de um prato ativo")
    public PratoDTO.PublicoResponse detalhe(@PathVariable Long id) {
        return pratoService.detalhePublico(id);
    }
}
