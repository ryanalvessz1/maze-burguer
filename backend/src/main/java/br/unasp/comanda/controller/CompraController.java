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
@RequestMapping("/api/admin/compras")
@PreAuthorize(Perfis.GESTAO)
@Tag(name = "Compras", description = "RASCUNHO > ENVIADO > RECEBIDO")
public class CompraController {

    private final CompraService service;

    public CompraController(CompraService service) {
        this.service = service;
    }

    @GetMapping
    public Page<CompraDTO.Response> listar(@RequestParam(required = false) StatusCompra status,
                                           @RequestParam(required = false) Long fornecedorId,
                                           @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return service.listar(status, fornecedorId, pageable);
    }

    @GetMapping("/{id}")
    public CompraDTO.Response buscar(@PathVariable Long id) {
        return service.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria pedido de compra em RASCUNHO (preco opcional: usa o do catalogo)")
    public CompraDTO.Response criar(@Valid @RequestBody CompraDTO.Request req, @AuthenticationPrincipal UsuarioLogado logado) {
        return service.criar(req, logado);
    }

    @PutMapping("/{id}")
    public CompraDTO.Response atualizar(@PathVariable Long id, @Valid @RequestBody CompraDTO.Request req) {
        return service.atualizar(id, req);
    }

    @PatchMapping("/{id}/enviar")
    @Operation(summary = "RASCUNHO -> ENVIADO")
    public CompraDTO.Response enviar(@PathVariable Long id) {
        return service.enviar(id);
    }

    @PostMapping("/{id}/receber")
    @Operation(summary = "Registra o recebimento: entrada no estoque + atualiza custo do ingrediente")
    public CompraDTO.Response receber(@PathVariable Long id, @Valid @RequestBody(required = false) CompraDTO.ReceberRequest req,
                                      @AuthenticationPrincipal UsuarioLogado logado) {
        return service.receber(id, req, logado);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Cancela o pedido de compra (exclusao logica)")
    public void cancelar(@PathVariable Long id) {
        service.cancelar(id);
    }
}
