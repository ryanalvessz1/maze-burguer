package br.unasp.comanda.service;

import br.unasp.comanda.dto.EstoqueDTO;
import br.unasp.comanda.entity.*;
import br.unasp.comanda.exception.RecursoNaoEncontradoException;
import br.unasp.comanda.exception.RegraNegocioException;
import br.unasp.comanda.repository.EstoqueMovimentacaoRepository;
import br.unasp.comanda.repository.FichaTecnicaRepository;
import br.unasp.comanda.repository.IngredienteRepository;
import br.unasp.comanda.repository.UsuarioRepository;
import br.unasp.comanda.security.UsuarioLogado;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Controle de estoque (RF-027 a RF-033).
 * O saldo NUNCA e um campo editavel: e sempre calculado pelas movimentacoes
 * (saldo = entradas + estornos - saidas), entao toda alteracao de estoque fica auditada.
 */
@Service
public class EstoqueService {

    /** Motivos permitidos para saida manual (RF-030). */
    private static final Set<MotivoMovimentacao> MOTIVOS_PERDA = EnumSet.of(
            MotivoMovimentacao.DESPERDICIO, MotivoMovimentacao.VENCIMENTO,
            MotivoMovimentacao.QUEBRA, MotivoMovimentacao.USO_INTERNO);

    private final EstoqueMovimentacaoRepository movRepository;
    private final IngredienteRepository ingredienteRepository;
    private final FichaTecnicaRepository fichaRepository;
    private final UsuarioRepository usuarioRepository;
    private final FichaTecnicaService fichaService;

    public EstoqueService(EstoqueMovimentacaoRepository movRepository, IngredienteRepository ingredienteRepository,
                          FichaTecnicaRepository fichaRepository, UsuarioRepository usuarioRepository,
                          FichaTecnicaService fichaService) {
        this.movRepository = movRepository;
        this.ingredienteRepository = ingredienteRepository;
        this.fichaRepository = fichaRepository;
        this.usuarioRepository = usuarioRepository;
        this.fichaService = fichaService;
    }

    // ================================================================ saldo e alertas

    /** Saldo de todos os ingredientes: Map<ingredienteId, saldo>. */
    @Transactional(readOnly = true)
    public Map<Long, BigDecimal> saldos() {
        Map<Long, BigDecimal> mapa = new HashMap<>();
        for (Object[] linha : movRepository.saldoTodos()) {
            mapa.put((Long) linha[0], (BigDecimal) linha[1]);
        }
        return mapa;
    }

    @Transactional(readOnly = true)
    public BigDecimal saldo(Long ingredienteId) {
        return movRepository.saldo(ingredienteId);
    }

    @Transactional(readOnly = true)
    public Page<EstoqueDTO.SaldoResponse> listarSaldo(String nome, Pageable pageable) {
        Map<Long, BigDecimal> saldos = saldos();
        Specification<Ingrediente> spec = (root, q, cb) -> {
            List<Predicate> p = new ArrayList<>();
            p.add(cb.equal(root.get("status"), StatusRegistro.ATIVO));
            if (nome != null && !nome.isBlank()) {
                p.add(cb.like(cb.lower(root.get("nome")), "%" + nome.toLowerCase() + "%"));
            }
            return cb.and(p.toArray(Predicate[]::new));
        };
        return ingredienteRepository.findAll(spec, pageable).map(i -> paraSaldo(i, saldos));
    }

    /** Ingredientes abaixo do estoque minimo (RF-032), os mais criticos primeiro. */
    @Transactional(readOnly = true)
    public Page<EstoqueDTO.SaldoResponse> alertas(Pageable pageable) {
        List<EstoqueDTO.SaldoResponse> criticos = listarCriticos();
        int inicio = (int) Math.min(pageable.getOffset(), criticos.size());
        int fim = Math.min(inicio + pageable.getPageSize(), criticos.size());
        return new PageImpl<>(criticos.subList(inicio, fim), pageable, criticos.size());
    }

    @Transactional(readOnly = true)
    public long contarAlertas() {
        return listarCriticos().size();
    }

    private List<EstoqueDTO.SaldoResponse> listarCriticos() {
        Map<Long, BigDecimal> saldos = saldos();
        return ingredienteRepository.findByStatusOrderByNomeAsc(StatusRegistro.ATIVO).stream()
                .map(i -> paraSaldo(i, saldos))
                .filter(EstoqueDTO.SaldoResponse::abaixoMinimo)
                .sorted(Comparator.comparing((EstoqueDTO.SaldoResponse s) -> percentualDoMinimo(s)))
                .toList();
    }

    private BigDecimal percentualDoMinimo(EstoqueDTO.SaldoResponse s) {
        return s.estoqueMinimo().signum() == 0 ? BigDecimal.ZERO
                : s.saldo().divide(s.estoqueMinimo(), 4, RoundingMode.HALF_UP);
    }

    public EstoqueDTO.SaldoResponse paraSaldo(Ingrediente i, Map<Long, BigDecimal> saldos) {
        BigDecimal saldo = saldos.getOrDefault(i.getId(), BigDecimal.ZERO);
        return new EstoqueDTO.SaldoResponse(i.getId(), i.getNome(), i.getSku(), i.getUnidadePadrao(),
                saldo.setScale(3, RoundingMode.HALF_UP), i.getEstoqueMinimo(),
                saldo.compareTo(i.getEstoqueMinimo()) < 0, i.getCustoUnitario(),
                saldo.multiply(i.getCustoUnitario()).setScale(2, RoundingMode.HALF_UP));
    }

    // ================================================================ movimentacoes manuais

    /** Entrada manual (ajuste) ou saida manual (perda) - RF-028 / RF-030. */
    @Transactional
    public EstoqueDTO.MovimentacaoResponse registrarManual(EstoqueDTO.MovimentacaoRequest req, UsuarioLogado logado) {
        Ingrediente ing = ingredienteRepository.findById(req.ingredienteId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Ingrediente", req.ingredienteId()));

        if (req.tipo() == TipoMovimentacao.ESTORNO) {
            throw new RegraNegocioException("Estorno e gerado automaticamente ao cancelar um pedido");
        }
        if (req.tipo() == TipoMovimentacao.SAIDA) {
            if (!MOTIVOS_PERDA.contains(req.motivo())) {
                throw new RegraNegocioException("Saida manual exige motivo: DESPERDICIO, VENCIMENTO, QUEBRA ou USO_INTERNO");
            }
            BigDecimal saldo = saldo(ing.getId());
            if (req.quantidade().compareTo(saldo) > 0) {
                throw new RegraNegocioException("Saldo insuficiente de " + ing.getNome() + ": disponivel "
                        + saldo.stripTrailingZeros().toPlainString() + " " + ing.getUnidadePadrao());
            }
        }
        if (req.tipo() == TipoMovimentacao.ENTRADA && req.motivo() != MotivoMovimentacao.AJUSTE) {
            throw new RegraNegocioException("Entrada manual deve usar o motivo AJUSTE (entradas de COMPRA sao automaticas)");
        }

        EstoqueMovimentacao m = nova(ing, req.tipo(), req.motivo(), req.quantidade(), logado);
        m.setLote(req.lote());
        m.setValidade(req.validade());
        m.setCustoUnitario(req.custoUnitario() != null ? req.custoUnitario() : ing.getCustoUnitario());
        m.setObservacao(req.observacao());
        return EstoqueDTO.MovimentacaoResponse.de(movRepository.save(m));
    }

    /** Historico de movimentacoes com filtros (RF-033). */
    @Transactional(readOnly = true)
    public Page<EstoqueDTO.MovimentacaoResponse> listarMovimentacoes(Long ingredienteId, TipoMovimentacao tipo,
                                                                    MotivoMovimentacao motivo, LocalDate inicio,
                                                                    LocalDate fim, Pageable pageable) {
        Specification<EstoqueMovimentacao> spec = (root, q, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (ingredienteId != null) p.add(cb.equal(root.get("ingrediente").get("id"), ingredienteId));
            if (tipo != null) p.add(cb.equal(root.get("tipo"), tipo));
            if (motivo != null) p.add(cb.equal(root.get("motivo"), motivo));
            if (inicio != null) p.add(cb.greaterThanOrEqualTo(root.get("createdAt"), inicio.atStartOfDay()));
            if (fim != null) p.add(cb.lessThan(root.get("createdAt"), fim.plusDays(1).atStartOfDay()));
            return cb.and(p.toArray(Predicate[]::new));
        };
        return movRepository.findAll(spec, pageable).map(EstoqueDTO.MovimentacaoResponse::de);
    }

    // ================================================================ integracao com pedidos

    /**
     * Quanto de cada ingrediente um pedido consome: ficha tecnica x quantidade / rendimento.
     * Resultado na unidade padrao de cada ingrediente.
     */
    @Transactional(readOnly = true)
    public Map<Ingrediente, BigDecimal> calcularConsumo(Map<Long, Integer> quantidadePorPrato) {
        Map<Long, FichaTecnica> fichas = fichaRepository.findByPratoIdIn(quantidadePorPrato.keySet()).stream()
                .collect(Collectors.toMap(f -> f.getPrato().getId(), Function.identity()));

        Map<Ingrediente, BigDecimal> consumo = new LinkedHashMap<>();
        quantidadePorPrato.forEach((pratoId, qtdPedida) -> {
            FichaTecnica ficha = fichas.get(pratoId);
            if (ficha == null) {
                return; // prato sem ficha nao consome estoque (nao deveria estar ATIVO - RN01)
            }
            for (FichaTecnicaItem item : ficha.getItens()) {
                BigDecimal porReceita = fichaService.quantidadeBruta(item);
                BigDecimal total = porReceita.multiply(BigDecimal.valueOf(qtdPedida))
                        .divide(BigDecimal.valueOf(ficha.getRendimento()), 3, RoundingMode.HALF_UP);
                consumo.merge(item.getIngrediente(), total, BigDecimal::add);
            }
        });
        return consumo;
    }

    /** RN03: se faltar algum ingrediente, lanca 422 listando o que falta. */
    @Transactional(readOnly = true)
    public void verificarDisponibilidade(Map<Ingrediente, BigDecimal> consumo) {
        Map<Long, BigDecimal> saldos = saldos();
        List<String> faltas = new ArrayList<>();
        consumo.forEach((ing, necessario) -> {
            BigDecimal disponivel = saldos.getOrDefault(ing.getId(), BigDecimal.ZERO);
            if (necessario.compareTo(disponivel) > 0) {
                faltas.add(ing.getNome() + ": necessario " + fmt(necessario) + " " + ing.getUnidadePadrao()
                        + ", disponivel " + fmt(disponivel) + " " + ing.getUnidadePadrao());
            }
        });
        if (!faltas.isEmpty()) {
            throw new RegraNegocioException("Estoque insuficiente para atender o pedido", faltas);
        }
    }

    /** RF-017 / RF-029: baixa automatica (SAIDA / VENDA). Chamado dentro do @Transactional do PedidoService. */
    @Transactional
    public void baixarPedido(Pedido pedido, Map<Ingrediente, BigDecimal> consumo, UsuarioLogado logado) {
        consumo.forEach((ing, qtd) -> {
            EstoqueMovimentacao m = nova(ing, TipoMovimentacao.SAIDA, MotivoMovimentacao.VENDA, qtd, logado);
            m.setPedido(pedido);
            m.setCustoUnitario(ing.getCustoUnitario());
            m.setObservacao("Baixa automatica do pedido #" + pedido.getId());
            movRepository.save(m);
        });
    }

    /** RF-018: devolve ao estoque tudo que o pedido baixou (movimentacao ESTORNO). */
    @Transactional
    public void estornarPedido(Pedido pedido, UsuarioLogado logado) {
        for (EstoqueMovimentacao saida : movRepository.findByPedidoIdAndTipo(pedido.getId(), TipoMovimentacao.SAIDA)) {
            EstoqueMovimentacao m = nova(saida.getIngrediente(), TipoMovimentacao.ESTORNO, MotivoMovimentacao.ESTORNO,
                    saida.getQuantidade(), logado);
            m.setPedido(pedido);
            m.setCustoUnitario(saida.getCustoUnitario());
            m.setObservacao("Estorno do pedido #" + pedido.getId() + " cancelado");
            movRepository.save(m);
        }
    }

    /** Entrada automatica ao receber compra (RF-025 / RF-028). */
    @Transactional
    public void entradaCompra(PedidoCompraItem item, String lote, LocalDate validade, UsuarioLogado logado) {
        EstoqueMovimentacao m = nova(item.getIngrediente(), TipoMovimentacao.ENTRADA, MotivoMovimentacao.COMPRA,
                item.getQuantidade(), logado);
        m.setPedidoCompra(item.getPedidoCompra());
        m.setCustoUnitario(item.getPrecoUnitario());
        m.setLote(lote);
        m.setValidade(validade);
        m.setObservacao("Recebimento da compra #" + item.getPedidoCompra().getId());
        movRepository.save(m);
    }

    // ================================================================ auxiliares

    private EstoqueMovimentacao nova(Ingrediente ing, TipoMovimentacao tipo, MotivoMovimentacao motivo,
                                     BigDecimal qtd, UsuarioLogado logado) {
        EstoqueMovimentacao m = new EstoqueMovimentacao();
        m.setIngrediente(ing);
        m.setTipo(tipo);
        m.setMotivo(motivo);
        m.setQuantidade(qtd);
        if (logado != null) {
            m.setUsuario(usuarioRepository.getReferenceById(logado.id()));
        }
        return m;
    }

    private static String fmt(BigDecimal v) {
        return v.setScale(3, RoundingMode.HALF_UP).stripTrailingZeros().toPlainString();
    }
}
