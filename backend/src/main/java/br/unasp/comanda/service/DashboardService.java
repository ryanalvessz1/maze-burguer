package br.unasp.comanda.service;

import br.unasp.comanda.dto.DashboardDTO;
import br.unasp.comanda.entity.FichaTecnica;
import br.unasp.comanda.entity.StatusPedido;
import br.unasp.comanda.repository.FichaTecnicaRepository;
import br.unasp.comanda.repository.PedidoItemRepository;
import br.unasp.comanda.repository.PedidoRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Indicadores do dashboard (RF-034 a RF-037). As agregacoes sao feitas por queries no repository. */
@Service
public class DashboardService {

    private final PedidoRepository pedidoRepository;
    private final PedidoItemRepository pedidoItemRepository;
    private final FichaTecnicaRepository fichaRepository;
    private final FichaTecnicaService fichaService;
    private final EstoqueService estoqueService;

    public DashboardService(PedidoRepository pedidoRepository, PedidoItemRepository pedidoItemRepository,
                            FichaTecnicaRepository fichaRepository, FichaTecnicaService fichaService,
                            EstoqueService estoqueService) {
        this.pedidoRepository = pedidoRepository;
        this.pedidoItemRepository = pedidoItemRepository;
        this.fichaRepository = fichaRepository;
        this.fichaService = fichaService;
        this.estoqueService = estoqueService;
    }

    /** KPIs do dia: faturamento, total de pedidos, ticket medio e food cost medio (RF-034). */
    @Transactional(readOnly = true)
    public DashboardDTO.ResumoResponse resumo(LocalDate data) {
        LocalDateTime inicio = data.atStartOfDay();
        LocalDateTime fim = data.plusDays(1).atStartOfDay();

        BigDecimal faturamento = pedidoRepository.somarFaturamento(inicio, fim);
        long pedidos = pedidoRepository.contarPedidos(inicio, fim);
        BigDecimal ticket = pedidos == 0 ? BigDecimal.ZERO
                : faturamento.divide(BigDecimal.valueOf(pedidos), 2, RoundingMode.HALF_UP);
        long emAndamento = pedidoRepository.countByStatusIn(EnumSet.of(StatusPedido.RECEBIDO, StatusPedido.CONFIRMADO,
                StatusPedido.EM_PREPARO, StatusPedido.PRONTO, StatusPedido.SAIU_ENTREGA));

        return new DashboardDTO.ResumoResponse(data, faturamento.setScale(2, RoundingMode.HALF_UP), pedidos, ticket,
                foodCostMedio(inicio, fim), emAndamento, estoqueService.contarAlertas());
    }

    /**
     * Food cost medio ponderado pelas vendas do periodo:
     * SUM(custo da porcao x qtd vendida) / SUM(faturamento) x 100.
     */
    private BigDecimal foodCostMedio(LocalDateTime inicio, LocalDateTime fim) {
        List<Object[]> vendas = pedidoItemRepository.vendasPorPrato(inicio, fim);
        if (vendas.isEmpty()) {
            return BigDecimal.ZERO;
        }
        Set<Long> ids = vendas.stream().map(v -> (Long) v[0]).collect(Collectors.toSet());
        Map<Long, FichaTecnica> fichas = fichaRepository.findByPratoIdIn(ids).stream()
                .collect(Collectors.toMap(f -> f.getPrato().getId(), Function.identity()));

        BigDecimal custoTotal = BigDecimal.ZERO;
        BigDecimal receitaTotal = BigDecimal.ZERO;
        for (Object[] v : vendas) {
            FichaTecnica ficha = fichas.get((Long) v[0]);
            long qtd = ((Number) v[1]).longValue();
            BigDecimal receita = (BigDecimal) v[2];
            if (ficha != null) {
                custoTotal = custoTotal.add(fichaService.calcularCustoPorcao(ficha).multiply(BigDecimal.valueOf(qtd)));
                receitaTotal = receitaTotal.add(receita);
            }
        }
        return receitaTotal.signum() == 0 ? BigDecimal.ZERO : FichaTecnicaService.foodCost(custoTotal, receitaTotal);
    }

    /** Top 5 pratos mais vendidos no periodo (RF-035). */
    @Transactional(readOnly = true)
    public List<DashboardDTO.TopPratoResponse> topPratos(LocalDate inicio, LocalDate fim, int limite) {
        return pedidoItemRepository.topPratos(inicio.atStartOfDay(), fim.plusDays(1).atStartOfDay(), PageRequest.of(0, limite))
                .stream()
                .map(r -> new DashboardDTO.TopPratoResponse((Long) r[0], (String) r[1], ((Number) r[2]).longValue(),
                        ((BigDecimal) r[3]).setScale(2, RoundingMode.HALF_UP)))
                .toList();
    }

    /** Faturamento diario do periodo (RF-037). Dias sem venda aparecem com zero. */
    @Transactional(readOnly = true)
    public List<DashboardDTO.VendaDiaResponse> vendasPorPeriodo(LocalDate inicio, LocalDate fim) {
        Map<LocalDate, Object[]> porDia = new HashMap<>();
        for (Object[] r : pedidoRepository.vendasPorDia(inicio.atStartOfDay(), fim.plusDays(1).atStartOfDay())) {
            LocalDate dia = r[0] instanceof Date d ? d.toLocalDate() : (LocalDate) r[0];
            porDia.put(dia, r);
        }
        List<DashboardDTO.VendaDiaResponse> lista = new ArrayList<>();
        for (LocalDate d = inicio; !d.isAfter(fim); d = d.plusDays(1)) {
            Object[] r = porDia.get(d);
            BigDecimal fat = r == null ? BigDecimal.ZERO : new BigDecimal(r[1].toString()).setScale(2, RoundingMode.HALF_UP);
            long qtd = r == null ? 0 : ((Number) r[2]).longValue();
            BigDecimal ticket = qtd == 0 ? BigDecimal.ZERO : fat.divide(BigDecimal.valueOf(qtd), 2, RoundingMode.HALF_UP);
            lista.add(new DashboardDTO.VendaDiaResponse(d, fat, qtd, ticket));
        }
        return lista;
    }
}
