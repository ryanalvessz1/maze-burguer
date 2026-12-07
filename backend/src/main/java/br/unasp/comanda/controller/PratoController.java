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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/pratos")
@PreAuthorize(Perfis.GESTAO)
@Tag(name = "Pratos e fichas tecnicas")
public class PratoController {

    private final PratoService pratoService;
    private final FichaTecnicaService fichaService;

    public PratoController(PratoService pratoService, FichaTecnicaService fichaService) {
        this.pratoService = pratoService;
        this.fichaService = fichaService;
    }

    @GetMapping
    @Operation(summary = "Lista pratos (paginado) com custo e food cost")
    public Page<PratoDTO.Response> listar(@RequestParam(required = false) String nome,
                                          @RequestParam(required = false) Long categoriaId,
                                          @RequestParam(required = false) StatusPrato status,
                                          @ParameterObject @PageableDefault(size = 20, sort = "nome") Pageable pageable) {
        return pratoService.listar(nome, categoriaId, status, pageable);
    }

    @GetMapping("/{id}")
    public PratoDTO.Response buscar(@PathVariable Long id) {
        return pratoService.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PratoDTO.Response criar(@Valid @RequestBody PratoDTO.Request req) {
        return pratoService.criar(req);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualiza o prato. So pode ficar ATIVO com ficha tecnica (RN01)")
    public PratoDTO.Response atualizar(@PathVariable Long id, @Valid @RequestBody PratoDTO.Request req) {
        return pratoService.atualizar(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Inativa o prato (exclusao logica)")
    public void desativar(@PathVariable Long id) {
        pratoService.desativar(id);
    }

    @GetMapping("/{id}/custo")
    @Operation(summary = "Custo calculado + food cost (com alerta se > 35%)")
    public FichaTecnicaDTO.Response custo(@PathVariable Long id) {
        return pratoService.custo(id);
    }

    @GetMapping("/{id}/ficha")
    public FichaTecnicaDTO.Response ficha(@PathVariable Long id) {
        return fichaService.buscar(id);
    }

    @PostMapping("/{id}/ficha")
    @ResponseStatus(HttpStatus.CREATED)
    public FichaTecnicaDTO.Response criarFicha(@PathVariable Long id, @Valid @RequestBody FichaTecnicaDTO.Request req) {
        return fichaService.salvar(id, req);
    }

    @PutMapping("/{id}/ficha")
    public FichaTecnicaDTO.Response atualizarFicha(@PathVariable Long id, @Valid @RequestBody FichaTecnicaDTO.Request req) {
        return fichaService.salvar(id, req);
    }

    @PostMapping("/simular-custo")
    @Operation(summary = "Calcula custo e food cost de uma ficha SEM salvar (custo em tempo real no formulario)")
    public FichaTecnicaDTO.Response simular(@RequestParam BigDecimal precoVenda, @Valid @RequestBody FichaTecnicaDTO.Request req) {
        return fichaService.simular(precoVenda, req);
    }
}
