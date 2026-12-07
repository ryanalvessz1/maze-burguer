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
@RequestMapping("/api/admin/pedidos")
@PreAuthorize(Perfis.EQUIPE)
@Tag(name = "Pedidos (cozinha)", description = "ADMIN, GERENTE e COZINHEIRO")
public class AdminPedidoController {

    private final PedidoService service;

    public AdminPedidoController(PedidoService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista pedidos com filtros (data, status, canal) e paginacao")
    public Page<PedidoDTO.Response> listar(
            @RequestParam(required = false) StatusPedido status,
            @RequestParam(required = false) CanalPedido canal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return service.listar(status, canal, dataInicio, dataFim, pageable);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalhe completo do pedido")
    public PedidoDTO.Response detalhe(@PathVariable Long id) {
        return service.buscar(id);
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Avanca o status. Ao CONFIRMAR, da baixa automatica no estoque")
    public PedidoDTO.Response mudarStatus(@PathVariable Long id, @Valid @RequestBody PedidoDTO.StatusRequest req,
                                          @AuthenticationPrincipal UsuarioLogado logado) {
        return service.mudarStatus(id, req.status(), logado);
    }

    @PatchMapping("/{id}/cancelar")
    @Operation(summary = "Cancela com motivo e estorna o estoque. Apos EM_PREPARO so GERENTE/ADMIN")
    public PedidoDTO.Response cancelar(@PathVariable Long id, @Valid @RequestBody PedidoDTO.CancelarRequest req,
                                       @AuthenticationPrincipal UsuarioLogado logado) {
        return service.cancelarPeloPainel(id, req.motivo(), logado);
    }
}
