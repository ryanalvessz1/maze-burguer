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
@RequestMapping("/api/pedidos")
@PreAuthorize(Perfis.CLIENTE)
@Tag(name = "Pedidos do cliente")
public class PedidoController {

    private final PedidoService service;

    public PedidoController(PedidoService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria o pedido a partir do carrinho (valida estoque: 422 se faltar)")
    public PedidoDTO.Response criar(@Valid @RequestBody PedidoDTO.CriarRequest req,
                                    @AuthenticationPrincipal UsuarioLogado logado) {
        return service.criar(req, logado);
    }

    @GetMapping("/meus")
    @Operation(summary = "Historico de pedidos do cliente logado (mais recentes primeiro)")
    public Page<PedidoDTO.Response> meus(@AuthenticationPrincipal UsuarioLogado logado,
                                         @ParameterObject @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return service.meusPedidos(logado, pageable);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalhe de um pedido do cliente logado")
    public PedidoDTO.Response detalhe(@PathVariable Long id, @AuthenticationPrincipal UsuarioLogado logado) {
        return service.buscarDoCliente(id, logado);
    }

    @GetMapping("/{id}/status")
    @Operation(summary = "Status atual + timeline do pedido")
    public PedidoDTO.StatusResponse status(@PathVariable Long id, @AuthenticationPrincipal UsuarioLogado logado) {
        return service.status(id, logado);
    }

    @PatchMapping("/{id}/cancelar")
    @Operation(summary = "Cliente cancela o proprio pedido (somente antes de EM_PREPARO)")
    public PedidoDTO.Response cancelar(@PathVariable Long id, @Valid @RequestBody PedidoDTO.CancelarRequest req,
                                       @AuthenticationPrincipal UsuarioLogado logado) {
        return service.cancelarPeloCliente(id, req.motivo(), logado);
    }
}
