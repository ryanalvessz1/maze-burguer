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
@RequestMapping("/api/admin/cotacao")
@PreAuthorize(Perfis.GESTAO)
@Tag(name = "Cotacao")
public class CotacaoController {

    private final FornecedorService service;

    public CotacaoController(FornecedorService service) {
        this.service = service;
    }

    @GetMapping("/{ingredienteId}")
    @Operation(summary = "Comparativo de precos entre fornecedores (mais barato primeiro)")
    public FornecedorDTO.CotacaoResponse cotacao(@PathVariable Long ingredienteId) {
        return service.cotacao(ingredienteId);
    }

    @GetMapping("/{ingredienteId}/historico")
    @Operation(summary = "Historico de precos por fornecedor (grafico de evolucao)")
    public List<FornecedorDTO.PrecoHistoricoResponse> historico(@PathVariable Long ingredienteId) {
        return service.historicoPrecos(ingredienteId);
    }
}
