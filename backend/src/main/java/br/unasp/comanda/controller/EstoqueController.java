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
@RequestMapping("/api/admin/estoque")
@PreAuthorize(Perfis.GESTAO)
@Tag(name = "Estoque")
public class EstoqueController {

    private final EstoqueService service;

    public EstoqueController(EstoqueService service) {
        this.service = service;
    }

    @GetMapping("/saldo")
    @Operation(summary = "Saldo em tempo real de cada ingrediente (entradas - saidas)")
    public Page<EstoqueDTO.SaldoResponse> saldo(@RequestParam(required = false) String nome,
                                                @ParameterObject @PageableDefault(size = 20, sort = "nome") Pageable pageable) {
        return service.listarSaldo(nome, pageable);
    }

    @GetMapping("/alertas")
    @Operation(summary = "Ingredientes abaixo do estoque minimo (totalElements = numero do badge)")
    public Page<EstoqueDTO.SaldoResponse> alertas(@ParameterObject @PageableDefault(size = 20) Pageable pageable) {
        return service.alertas(pageable);
    }

    @PostMapping("/movimentacao")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Entrada manual (AJUSTE) ou saida manual (DESPERDICIO, VENCIMENTO, QUEBRA, USO_INTERNO)")
    public EstoqueDTO.MovimentacaoResponse registrar(@Valid @RequestBody EstoqueDTO.MovimentacaoRequest req,
                                                     @AuthenticationPrincipal UsuarioLogado logado) {
        return service.registrarManual(req, logado);
    }

    @GetMapping("/movimentacoes")
    @Operation(summary = "Historico de entradas e saidas com filtros")
    public Page<EstoqueDTO.MovimentacaoResponse> movimentacoes(
            @RequestParam(required = false) Long ingredienteId,
            @RequestParam(required = false) TipoMovimentacao tipo,
            @RequestParam(required = false) MotivoMovimentacao motivo,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return service.listarMovimentacoes(ingredienteId, tipo, motivo, dataInicio, dataFim, pageable);
    }
}
