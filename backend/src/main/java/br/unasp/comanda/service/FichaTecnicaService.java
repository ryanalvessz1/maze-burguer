package br.unasp.comanda.service;

import br.unasp.comanda.dto.FichaTecnicaDTO;
import br.unasp.comanda.entity.*;
import br.unasp.comanda.exception.RecursoNaoEncontradoException;
import br.unasp.comanda.exception.RegraNegocioException;
import br.unasp.comanda.repository.FichaTecnicaRepository;
import br.unasp.comanda.repository.IngredienteRepository;
import br.unasp.comanda.repository.PratoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Ficha tecnica e calculo de custo (RF-011, RF-012, RF-013, RN02).
 *
 * Formula (RF-012): custo = SUM(quantidade x fator_correcao x custo_unitario) / rendimento
 * Food cost (RF-013): food_cost = custo / preco_venda x 100
 *   verde <= 30% | amarelo 30-35% | vermelho > 35%
 */
@Service
public class FichaTecnicaService {

    public static final BigDecimal LIMITE_VERDE = new BigDecimal("30");
    public static final BigDecimal LIMITE_AMARELO = new BigDecimal("35");
    private static final BigDecimal CEM = new BigDecimal("100");

    private final FichaTecnicaRepository fichaRepository;
    private final PratoRepository pratoRepository;
    private final IngredienteRepository ingredienteRepository;

    public FichaTecnicaService(FichaTecnicaRepository fichaRepository, PratoRepository pratoRepository,
                               IngredienteRepository ingredienteRepository) {
        this.fichaRepository = fichaRepository;
        this.pratoRepository = pratoRepository;
        this.ingredienteRepository = ingredienteRepository;
    }

    @Transactional(readOnly = true)
    public FichaTecnicaDTO.Response buscar(Long pratoId) {
        Prato prato = buscarPrato(pratoId);
        FichaTecnica ficha = fichaRepository.findByPratoId(pratoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Ficha tecnica do prato", pratoId));
        return montarResposta(ficha, prato);
    }

    /** Cria ou substitui a ficha tecnica do prato (POST e PUT). */
    @Transactional
    public FichaTecnicaDTO.Response salvar(Long pratoId, FichaTecnicaDTO.Request req) {
        Prato prato = buscarPrato(pratoId);
        FichaTecnica ficha = fichaRepository.findByPratoId(pratoId).orElseGet(() -> {
            FichaTecnica nova = new FichaTecnica();
            nova.setPrato(prato);
            return nova;
        });
        preencher(ficha, req);
        if (ficha.getId() == null) {
            fichaRepository.save(ficha);
        } else {
            fichaRepository.flush(); // ficha ja gerenciada: grava itens novos/removidos
        }
        return montarResposta(ficha, prato);
    }

    /**
     * Calcula custo e food cost SEM salvar nada: usado para mostrar o custo em tempo real
     * enquanto a ficha e montada no formulario (inclusive de um prato ainda nao cadastrado).
     */
    @Transactional(readOnly = true)
    public FichaTecnicaDTO.Response simular(BigDecimal precoVenda, FichaTecnicaDTO.Request req) {
        Prato prato = new Prato();
        prato.setNome("Simulacao");
        prato.setPrecoVenda(precoVenda);
        FichaTecnica ficha = new FichaTecnica();
        ficha.setPrato(prato);
        preencher(ficha, req);
        return montarResposta(ficha, prato);
    }

    // ------------------------------------------------------------------ calculos

    /** Custo de UMA porcao do prato. */
    public BigDecimal calcularCustoPorcao(FichaTecnica ficha) {
        BigDecimal total = ficha.getItens().stream().map(this::custoItem).reduce(BigDecimal.ZERO, BigDecimal::add);
        return total.divide(BigDecimal.valueOf(ficha.getRendimento()), 4, RoundingMode.HALF_UP);
    }

    /**
     * qtd (convertida para a unidade do ingrediente) x fator de correcao x custo unitario.
     * Arredondado em centavos por linha, igual a tabela de exemplo do SRS (Hamburguer = R$ 15,30).
     */
    public BigDecimal custoItem(FichaTecnicaItem item) {
        return quantidadeBruta(item).multiply(item.getIngrediente().getCustoUnitario()).setScale(2, RoundingMode.HALF_UP);
    }

    /** Quantidade que sai do estoque por receita: qtd convertida x fator de correcao. */
    public BigDecimal quantidadeBruta(FichaTecnicaItem item) {
        Unidade unidadeIngrediente = item.getIngrediente().getUnidadePadrao();
        BigDecimal qtd = item.getUnidade().converter(item.getQuantidade(), unidadeIngrediente);
        return qtd.multiply(item.getFatorCorrecao());
    }

    public static BigDecimal foodCost(BigDecimal custo, BigDecimal precoVenda) {
        if (precoVenda == null || precoVenda.signum() <= 0) {
            return BigDecimal.ZERO;
        }
        return custo.multiply(CEM).divide(precoVenda, 1, RoundingMode.HALF_UP);
    }

    public static String cor(BigDecimal foodCost) {
        if (foodCost.compareTo(LIMITE_VERDE) <= 0) return "VERDE";
        if (foodCost.compareTo(LIMITE_AMARELO) <= 0) return "AMARELO";
        return "VERMELHO";
    }

    // ------------------------------------------------------------------ auxiliares

    private void preencher(FichaTecnica ficha, FichaTecnicaDTO.Request req) {
        List<Long> ids = req.itens().stream().map(FichaTecnicaDTO.ItemRequest::ingredienteId).distinct().toList();
        if (ids.size() != req.itens().size()) {
            throw new RegraNegocioException("O mesmo ingrediente aparece mais de uma vez na ficha tecnica");
        }
        Map<Long, Ingrediente> ingredientes = ingredienteRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Ingrediente::getId, Function.identity()));

        List<FichaTecnicaItem> novos = new ArrayList<>();
        for (FichaTecnicaDTO.ItemRequest r : req.itens()) {
            Ingrediente ing = ingredientes.get(r.ingredienteId());
            if (ing == null) {
                throw new RecursoNaoEncontradoException("Ingrediente", r.ingredienteId());
            }
            if (!r.unidade().compativelCom(ing.getUnidadePadrao())) {
                throw new RegraNegocioException("Unidade " + r.unidade() + " incompativel com o ingrediente "
                        + ing.getNome() + " (unidade padrao " + ing.getUnidadePadrao() + ")");
            }
            FichaTecnicaItem item = new FichaTecnicaItem();
            item.setFichaTecnica(ficha);
            item.setIngrediente(ing);
            item.setQuantidade(r.quantidade());
            item.setUnidade(r.unidade());
            item.setFatorCorrecao(r.fatorCorrecao());
            novos.add(item);
        }
        ficha.setRendimento(req.rendimento());
        ficha.setModoPreparo(req.modoPreparo());
        // orphanRemoval = true: os itens antigos removidos da lista sao apagados do banco
        ficha.getItens().clear();
        ficha.getItens().addAll(novos);
    }

    private FichaTecnicaDTO.Response montarResposta(FichaTecnica ficha, Prato prato) {
        List<FichaTecnicaDTO.ItemResponse> itens = ficha.getItens().stream().map(i -> new FichaTecnicaDTO.ItemResponse(
                i.getId(), i.getIngrediente().getId(), i.getIngrediente().getNome(), i.getQuantidade(), i.getUnidade(),
                i.getFatorCorrecao(), i.getIngrediente().getCustoUnitario(), i.getIngrediente().getUnidadePadrao(),
                custoItem(i).setScale(2, RoundingMode.HALF_UP))).toList();

        BigDecimal custoTotal = ficha.getItens().stream().map(this::custoItem).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal custoPorcao = calcularCustoPorcao(ficha);
        BigDecimal fc = foodCost(custoPorcao, prato.getPrecoVenda());
        String cor = cor(fc);
        // RN02: acima de 35% nao bloqueia, so avisa
        String alerta = "VERMELHO".equals(cor)
                ? "Atencao: food cost de " + fc + "% esta acima do limite de 35%. Revise o preco ou a receita."
                : null;

        return new FichaTecnicaDTO.Response(ficha.getId(), prato.getId(), prato.getNome(), prato.getPrecoVenda(),
                ficha.getRendimento(), ficha.getModoPreparo(), itens, custoTotal.setScale(2, RoundingMode.HALF_UP),
                custoPorcao.setScale(2, RoundingMode.HALF_UP), fc, cor, alerta);
    }

    private Prato buscarPrato(Long id) {
        return pratoRepository.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Prato", id));
    }
}
