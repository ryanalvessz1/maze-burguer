package br.unasp.comanda.service;

import br.unasp.comanda.dto.PedidoDTO;
import br.unasp.comanda.entity.*;
import br.unasp.comanda.exception.AcessoNegadoException;
import br.unasp.comanda.exception.RecursoNaoEncontradoException;
import br.unasp.comanda.exception.RegraNegocioException;
import br.unasp.comanda.repository.PedidoRepository;
import br.unasp.comanda.repository.PratoRepository;
import br.unasp.comanda.repository.UsuarioRepository;
import br.unasp.comanda.security.UsuarioLogado;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Pedidos do cliente e da cozinha (RF-006, RF-007, RF-008, RF-015 a RF-020, RN03, RN04).
 */
@Service
public class PedidoService {

    /** Status em que o estoque ja foi baixado (a baixa acontece ao CONFIRMAR). */
    private static final Set<StatusPedido> COM_BAIXA = EnumSet.of(
            StatusPedido.CONFIRMADO, StatusPedido.EM_PREPARO, StatusPedido.PRONTO, StatusPedido.SAIU_ENTREGA);

    /** RN04: a partir de EM_PREPARO so GERENTE ou ADMIN cancelam. */
    private static final Set<StatusPedido> CANCELA_SO_GESTOR = EnumSet.of(
            StatusPedido.EM_PREPARO, StatusPedido.PRONTO, StatusPedido.SAIU_ENTREGA);

    /** O cozinheiro so movimenta a producao: CONFIRMADO > EM_PREPARO > PRONTO. */
    private static final Set<StatusPedido> PERMITIDOS_COZINHEIRO = EnumSet.of(StatusPedido.EM_PREPARO, StatusPedido.PRONTO);

    private final PedidoRepository pedidoRepository;
    private final PratoRepository pratoRepository;
    private final UsuarioRepository usuarioRepository;
    private final EstoqueService estoqueService;

    public PedidoService(PedidoRepository pedidoRepository, PratoRepository pratoRepository,
                         UsuarioRepository usuarioRepository, EstoqueService estoqueService) {
        this.pedidoRepository = pedidoRepository;
        this.pratoRepository = pratoRepository;
        this.usuarioRepository = usuarioRepository;
        this.estoqueService = estoqueService;
    }

    // ================================================================ cliente

    /** Checkout (RF-006): transforma o carrinho em pedido com status RECEBIDO. */
    @Transactional
    public PedidoDTO.Response criar(PedidoDTO.CriarRequest req, UsuarioLogado logado) {
        Map<Long, Prato> pratos = pratoRepository.findAllById(
                        req.itens().stream().map(PedidoDTO.ItemRequest::pratoId).collect(Collectors.toSet()))
                .stream().collect(Collectors.toMap(Prato::getId, Function.identity()));

        Pedido pedido = new Pedido();
        pedido.setCliente(usuarioRepository.getReferenceById(logado.id()));
        pedido.setCanal(req.canal() != null ? req.canal() : CanalPedido.SITE);
        pedido.setEnderecoEntrega(req.enderecoEntrega());
        pedido.setFormaPagamento(req.formaPagamento());
        // Pagamento simulado: PIX/cartao ja ficam "pagos"; dinheiro e pago na entrega
        pedido.setPago(!"DINHEIRO".equals(req.formaPagamento()));
        pedido.setObservacoes(req.observacoes());

        BigDecimal total = BigDecimal.ZERO;
        Map<Long, Integer> qtdPorPrato = new LinkedHashMap<>();
        for (PedidoDTO.ItemRequest r : req.itens()) {
            Prato prato = pratos.get(r.pratoId());
            if (prato == null) {
                throw new RecursoNaoEncontradoException("Prato", r.pratoId());
            }
            if (prato.getStatus() != StatusPrato.ATIVO) {
                throw new RegraNegocioException("O prato '" + prato.getNome() + "' nao esta disponivel no momento");
            }
            PedidoItem item = new PedidoItem();
            item.setPedido(pedido);
            item.setPrato(prato);
            item.setQuantidade(r.quantidade());
            item.setPrecoUnitario(prato.getPrecoVenda()); // preco vem do banco, nunca do front
            item.setObservacoes(r.observacoes());
            pedido.getItens().add(item);
            total = total.add(prato.getPrecoVenda().multiply(BigDecimal.valueOf(r.quantidade())));
            qtdPorPrato.merge(prato.getId(), r.quantidade(), Integer::sum);
        }
        pedido.setValorTotal(total);

        // RN03: sem estoque = sem pedido (422 dizendo o que falta)
        estoqueService.verificarDisponibilidade(estoqueService.calcularConsumo(qtdPorPrato));

        registrarHistorico(pedido, StatusPedido.RECEBIDO, logado);
        return PedidoDTO.Response.de(gravar(pedido));
    }

    @Transactional(readOnly = true)
    public Page<PedidoDTO.Response> meusPedidos(UsuarioLogado logado, Pageable pageable) {
        return pedidoRepository.findByClienteId(logado.id(), pageable).map(PedidoDTO.Response::de);
    }

    @Transactional(readOnly = true)
    public PedidoDTO.Response buscarDoCliente(Long id, UsuarioLogado logado) {
        return PedidoDTO.Response.de(pedidoDoCliente(id, logado));
    }

    @Transactional(readOnly = true)
    public PedidoDTO.StatusResponse status(Long id, UsuarioLogado logado) {
        PedidoDTO.Response p = PedidoDTO.Response.de(pedidoDoCliente(id, logado));
        return new PedidoDTO.StatusResponse(p.id(), p.status(), p.updatedAt(), p.motivoCancelamento(), p.historico());
    }

    @Transactional
    public PedidoDTO.Response cancelarPeloCliente(Long id, String motivo, UsuarioLogado logado) {
        return PedidoDTO.Response.de(cancelar(pedidoDoCliente(id, logado), motivo, logado));
    }

    // ================================================================ painel (cozinha / gestao)

    /** Lista com filtros e paginacao (RF-019). */
    @Transactional(readOnly = true)
    public Page<PedidoDTO.Response> listar(StatusPedido status, CanalPedido canal, LocalDate inicio, LocalDate fim,
                                           Pageable pageable) {
        Specification<Pedido> spec = (root, q, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (status != null) p.add(cb.equal(root.get("status"), status));
            if (canal != null) p.add(cb.equal(root.get("canal"), canal));
            if (inicio != null) p.add(cb.greaterThanOrEqualTo(root.get("createdAt"), inicio.atStartOfDay()));
            if (fim != null) p.add(cb.lessThan(root.get("createdAt"), fim.plusDays(1).atStartOfDay()));
            return cb.and(p.toArray(Predicate[]::new));
        };
        return pedidoRepository.findAll(spec, pageable).map(PedidoDTO.Response::de);
    }

    @Transactional(readOnly = true)
    public PedidoDTO.Response buscar(Long id) {
        return PedidoDTO.Response.de(buscarEntidade(id));
    }

    /**
     * Avanca o status (RF-016). So aceita o PROXIMO passo do fluxo.
     * Ao ir para CONFIRMADO, da baixa no estoque - tudo na MESMA transacao (RF-017):
     * se faltar ingrediente, nada e gravado.
     */
    @Transactional
    public PedidoDTO.Response mudarStatus(Long id, StatusPedido novo, UsuarioLogado logado) {
        Pedido pedido = buscarEntidade(id);
        StatusPedido atual = pedido.getStatus();

        if (novo == StatusPedido.CANCELADO) {
            throw new RegraNegocioException("Para cancelar use PATCH /api/admin/pedidos/{id}/cancelar informando o motivo");
        }
        if (atual.isFinal()) {
            throw new RegraNegocioException("Pedido ja esta " + atual + " e nao pode mais mudar de status");
        }
        if (novo != atual.proximo()) {
            throw new RegraNegocioException("Transicao invalida: " + atual + " -> " + novo
                    + ". O proximo status permitido e " + atual.proximo());
        }
        if (logado.perfil() == Perfil.COZINHEIRO && !PERMITIDOS_COZINHEIRO.contains(novo)) {
            throw new AcessoNegadoException("Cozinheiro so pode mudar para EM_PREPARO ou PRONTO");
        }

        if (novo == StatusPedido.CONFIRMADO) {
            Map<Long, Integer> qtdPorPrato = new LinkedHashMap<>();
            pedido.getItens().forEach(i -> qtdPorPrato.merge(i.getPrato().getId(), i.getQuantidade(), Integer::sum));
            Map<Ingrediente, BigDecimal> consumo = estoqueService.calcularConsumo(qtdPorPrato);
            estoqueService.verificarDisponibilidade(consumo);   // RN03 de novo: o estoque pode ter mudado
            estoqueService.baixarPedido(pedido, consumo, logado);
        }
        if (novo == StatusPedido.FINALIZADO) {
            pedido.setPago(true); // pagamento em dinheiro e recebido na entrega
        }
        pedido.setStatus(novo);
        registrarHistorico(pedido, novo, logado);
        return PedidoDTO.Response.de(gravar(pedido));
    }

    @Transactional
    public PedidoDTO.Response cancelarPeloPainel(Long id, String motivo, UsuarioLogado logado) {
        return PedidoDTO.Response.de(cancelar(buscarEntidade(id), motivo, logado));
    }

    /**
     * Cancelamento com estorno (RF-018 / RN04).
     * Antes de EM_PREPARO qualquer um cancela; depois, so GERENTE ou ADMIN.
     * Se o estoque ja tinha sido baixado, gera movimentacoes de ESTORNO.
     */
    private Pedido cancelar(Pedido pedido, String motivo, UsuarioLogado logado) {
        StatusPedido atual = pedido.getStatus();
        if (atual.isFinal()) {
            throw new RegraNegocioException("Pedido ja esta " + atual + " e nao pode ser cancelado");
        }
        if (CANCELA_SO_GESTOR.contains(atual) && !logado.isGestor()) {
            throw new AcessoNegadoException("Pedido " + atual + ": apenas GERENTE ou ADMIN podem cancelar");
        }
        if (COM_BAIXA.contains(atual)) {
            estoqueService.estornarPedido(pedido, logado);
        }
        pedido.setStatus(StatusPedido.CANCELADO);
        pedido.setMotivoCancelamento(motivo);
        registrarHistorico(pedido, StatusPedido.CANCELADO, logado);
        return gravar(pedido);
    }

    // ================================================================ auxiliares

    private void registrarHistorico(Pedido pedido, StatusPedido status, UsuarioLogado logado) {
        PedidoStatusHistorico h = new PedidoStatusHistorico();
        h.setPedido(pedido);
        h.setStatus(status);
        h.setUsuario(usuarioRepository.getReferenceById(logado.id()));
        pedido.getHistorico().add(h);
    }

    /**
     * Pedido novo: save() faz o INSERT (com itens e historico em cascata).
     * Pedido existente: ja esta gerenciado pelo JPA, entao basta o flush() para gravar as alteracoes.
     */
    private Pedido gravar(Pedido pedido) {
        if (pedido.getId() == null) {
            return pedidoRepository.save(pedido);
        }
        pedidoRepository.flush();
        return pedido;
    }

    private Pedido buscarEntidade(Long id) {
        return pedidoRepository.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Pedido", id));
    }

    /** O cliente so enxerga os proprios pedidos (pedido de outro cliente = 404). */
    private Pedido pedidoDoCliente(Long id, UsuarioLogado logado) {
        Pedido p = buscarEntidade(id);
        if (!p.getCliente().getId().equals(logado.id())) {
            throw new RecursoNaoEncontradoException("Pedido", id);
        }
        return p;
    }
}
