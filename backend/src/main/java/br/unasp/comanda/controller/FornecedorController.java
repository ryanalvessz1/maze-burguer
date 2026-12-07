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
@RequestMapping("/api/admin/fornecedores")
@PreAuthorize(Perfis.GESTAO)
@Tag(name = "Fornecedores e catalogo")
public class FornecedorController {

    private final FornecedorService service;

    public FornecedorController(FornecedorService service) {
        this.service = service;
    }

    @GetMapping
    public Page<FornecedorDTO.Response> listar(@RequestParam(required = false) String busca,
                                               @RequestParam(required = false) StatusRegistro status,
                                               @ParameterObject @PageableDefault(size = 20, sort = "razaoSocial") Pageable pageable) {
        return service.listar(busca, status, pageable);
    }

    @GetMapping("/{id}")
    public FornecedorDTO.Response buscar(@PathVariable Long id) {
        return service.buscar(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastra fornecedor (CNPJ validado pelo algoritmo)")
    public FornecedorDTO.Response criar(@Valid @RequestBody FornecedorDTO.Request req) {
        return service.criar(req);
    }

    @PutMapping("/{id}")
    public FornecedorDTO.Response atualizar(@PathVariable Long id, @Valid @RequestBody FornecedorDTO.Request req) {
        return service.atualizar(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void desativar(@PathVariable Long id) {
        service.desativar(id);
    }

    // ---------- catalogo ----------

    @GetMapping("/{id}/produtos")
    @Operation(summary = "Catalogo: ingredientes que o fornecedor vende")
    public Page<FornecedorDTO.ProdutoResponse> produtos(@PathVariable Long id,
                                                        @ParameterObject @PageableDefault(size = 50) Pageable pageable) {
        return service.listarProdutos(id, pageable);
    }

    @PostMapping("/{id}/produtos")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Adiciona ingrediente ao catalogo (ou atualiza o preco se ja existir)")
    public FornecedorDTO.ProdutoResponse adicionarProduto(@PathVariable Long id,
                                                          @Valid @RequestBody FornecedorDTO.ProdutoRequest req) {
        return service.salvarProduto(id, req);
    }

    @PutMapping("/{id}/produtos/{produtoId}")
    public FornecedorDTO.ProdutoResponse atualizarProduto(@PathVariable Long id, @PathVariable Long produtoId,
                                                          @Valid @RequestBody FornecedorDTO.ProdutoRequest req) {
        return service.atualizarProduto(id, produtoId, req);
    }

    @DeleteMapping("/{id}/produtos/{produtoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerProduto(@PathVariable Long id, @PathVariable Long produtoId) {
        service.removerProduto(id, produtoId);
    }
}
