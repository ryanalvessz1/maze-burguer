package br.unasp.comanda.service;

import br.unasp.comanda.dto.CompraDTO;
import br.unasp.comanda.entity.*;
import br.unasp.comanda.exception.RecursoNaoEncontradoException;
import br.unasp.comanda.exception.RegraNegocioException;
import br.unasp.comanda.repository.PedidoCompraRepository;
import br.unasp.comanda.repository.UsuarioRepository;
import br.unasp.comanda.security.UsuarioLogado;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Pedidos de compra (RF-024, RF-025, RN05).
 * Fluxo: RASCUNHO > ENVIADO > RECEBIDO (ou CANCELADO).
 * Quantidade e preco sempre na unidade padrao do ingrediente.
 */
@Service
public class CompraService {

    private final PedidoCompraRepository compraRepository;
    private final UsuarioRepository usuarioRepository;
    private final FornecedorService fornecedorService;
    private final IngredienteService ingredienteService;
    private final EstoqueService estoqueService;

    public CompraService(PedidoCompraRepository compraRepository, UsuarioRepository usuarioRepository,
                         FornecedorService fornecedorService, IngredienteService ingredienteService,
                         EstoqueService estoqueService) {
        this.compraRepository = compraRepository;
        this.usuarioRepository = usuarioRepository;
        this.fornecedorService = fornecedorService;
        this.ingredienteService = ingredienteService;
        this.estoqueService = estoqueService;
    }

    @Transactional(readOnly = true)
    public Page<CompraDTO.Response> listar(StatusCompra status, Long fornecedorId, Pageable pageable) {
        Specification<PedidoCompra> spec = (root, q, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (status != null) p.add(cb.equal(root.get("status"), status));
            if (fornecedorId != null) p.add(cb.equal(root.get("fornecedor").get("id"), fornecedorId));
            return cb.and(p.toArray(Predicate[]::new));
        };
        return compraRepository.findAll(spec, pageable).map(CompraDTO.Response::de);
    }

    @Transactional(readOnly = true)
    public CompraDTO.Response buscar(Long id) {
        return CompraDTO.Response.de(buscarEntidade(id));
    }

    @Transactional
    public CompraDTO.Response criar(CompraDTO.Request req, UsuarioLogado logado) {
        PedidoCompra c = new PedidoCompra();
        c.setUsuario(usuarioRepository.getReferenceById(logado.id()));
        preencher(c, req);
        return CompraDTO.Response.de(compraRepository.save(c));
    }

    @Transactional
    public CompraDTO.Response atualizar(Long id, CompraDTO.Request req) {
        PedidoCompra c = buscarEntidade(id);
        exigirStatus(c, StatusCompra.RASCUNHO, "Somente compras em RASCUNHO podem ser editadas");
        preencher(c, req);
        compraRepository.flush();
        return CompraDTO.Response.de(c);
    }

    @Transactional
    public CompraDTO.Response enviar(Long id) {
        PedidoCompra c = buscarEntidade(id);
        exigirStatus(c, StatusCompra.RASCUNHO, "Somente compras em RASCUNHO podem ser enviadas");
        c.setStatus(StatusCompra.ENVIADO);
        return CompraDTO.Response.de(c);
    }

    /** DELETE = cancelar (RN06: nunca apaga). */
    @Transactional
    public void cancelar(Long id) {
        PedidoCompra c = buscarEntidade(id);
        if (c.getStatus() == StatusCompra.RECEBIDO || c.getStatus() == StatusCompra.CANCELADO) {
            throw new RegraNegocioException("Compra " + c.getStatus() + " nao pode ser cancelada");
        }
        c.setStatus(StatusCompra.CANCELADO);
    }

    /**
     * Recebimento da mercadoria (RF-025):
     *  1. cria ENTRADA no estoque para cada item (motivo COMPRA)
     *  2. atualiza o custo unitario do ingrediente para o preco pago (RN05)
     *  3. registra o preco no historico (grafico RF-026)
     * Como o custo dos pratos e calculado a partir do custo dos ingredientes,
     * o food cost de todos os pratos que usam o ingrediente e recalculado automaticamente.
     */
    @Transactional
    public CompraDTO.Response receber(Long id, CompraDTO.ReceberRequest req, UsuarioLogado logado) {
        PedidoCompra c = buscarEntidade(id);
        exigirStatus(c, StatusCompra.ENVIADO, "Somente compras ENVIADAS podem ser recebidas");
        String lote = req != null ? req.lote() : null;
        var validade = req != null ? req.validade() : null;

        for (PedidoCompraItem item : c.getItens()) {
            estoqueService.entradaCompra(item, lote, validade, logado);
            item.getIngrediente().setCustoUnitario(item.getPrecoUnitario());          // RN05
            fornecedorService.registrarPreco(c.getFornecedor(), item.getIngrediente(), item.getPrecoUnitario());
        }
        c.setStatus(StatusCompra.RECEBIDO);
        c.setRecebidoAt(LocalDateTime.now());
        return CompraDTO.Response.de(c);
    }

    // ================================================================ auxiliares

    private void preencher(PedidoCompra c, CompraDTO.Request req) {
        Fornecedor f = fornecedorService.buscarEntidade(req.fornecedorId());
        if (f.getStatus() != StatusRegistro.ATIVO) {
            throw new RegraNegocioException("Fornecedor inativo");
        }
        c.setFornecedor(f);
        c.setObservacoes(req.observacoes());

        List<PedidoCompraItem> itens = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (CompraDTO.ItemRequest r : req.itens()) {
            Ingrediente ing = ingredienteService.buscarEntidade(r.ingredienteId());
            BigDecimal preco = r.precoUnitario();
            if (preco == null) {
                // sem preco informado: usa o preco do catalogo deste fornecedor
                FornecedorProduto fp = fornecedorService.produtoDoCatalogo(f.getId(), ing.getId());
                if (fp == null) {
                    throw new RegraNegocioException(f.getRazaoSocial() + " nao vende " + ing.getNome()
                            + ". Informe o preco unitario ou cadastre no catalogo.");
                }
                preco = fornecedorService.precoNaUnidadePadrao(fp);
            }
            PedidoCompraItem item = new PedidoCompraItem();
            item.setPedidoCompra(c);
            item.setIngrediente(ing);
            item.setQuantidade(r.quantidade());
            item.setPrecoUnitario(preco);
            item.setSubtotal(r.quantidade().multiply(preco).setScale(2, RoundingMode.HALF_UP));
            itens.add(item);
            total = total.add(item.getSubtotal());
        }
        c.getItens().clear();
        c.getItens().addAll(itens);
        c.setValorTotal(total);
    }

    private void exigirStatus(PedidoCompra c, StatusCompra esperado, String msg) {
        if (c.getStatus() != esperado) {
            throw new RegraNegocioException(msg + " (status atual: " + c.getStatus() + ")");
        }
    }

    private PedidoCompra buscarEntidade(Long id) {
        return compraRepository.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Pedido de compra", id));
    }
}
