package br.unasp.comanda.service;

import br.unasp.comanda.dto.FichaTecnicaDTO;
import br.unasp.comanda.dto.PratoDTO;
import br.unasp.comanda.entity.*;
import br.unasp.comanda.exception.RecursoNaoEncontradoException;
import br.unasp.comanda.exception.RegraNegocioException;
import br.unasp.comanda.repository.FichaTecnicaRepository;
import br.unasp.comanda.repository.PratoRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Pratos: cardapio publico (RF-001, RF-002, RN09) e CRUD do painel (RF-010, RN01). */
@Service
public class PratoService {

    private final PratoRepository pratoRepository;
    private final FichaTecnicaRepository fichaRepository;
    private final CategoriaService categoriaService;
    private final FichaTecnicaService fichaService;

    public PratoService(PratoRepository pratoRepository, FichaTecnicaRepository fichaRepository,
                        CategoriaService categoriaService, FichaTecnicaService fichaService) {
        this.pratoRepository = pratoRepository;
        this.fichaRepository = fichaRepository;
        this.categoriaService = categoriaService;
        this.fichaService = fichaService;
    }

    // ================================================================ publico

    /** RN09: o cardapio publico so mostra pratos ATIVOS. */
    @Transactional(readOnly = true)
    public Page<PratoDTO.PublicoResponse> cardapio(Long categoriaId, Pageable pageable) {
        return pratoRepository.findCardapio(categoriaId, pageable).map(PratoDTO.PublicoResponse::de);
    }

    @Transactional(readOnly = true)
    public PratoDTO.PublicoResponse detalhePublico(Long id) {
        Prato p = pratoRepository.findWithCategoriaById(id)
                .filter(x -> x.getStatus() == StatusPrato.ATIVO)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Prato", id));
        return PratoDTO.PublicoResponse.de(p);
    }

    // ================================================================ painel

    @Transactional(readOnly = true)
    public Page<PratoDTO.Response> listar(String nome, Long categoriaId, StatusPrato status, Pageable pageable) {
        Specification<Prato> spec = (root, q, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (nome != null && !nome.isBlank()) p.add(cb.like(cb.lower(root.get("nome")), "%" + nome.toLowerCase() + "%"));
            if (categoriaId != null) p.add(cb.equal(root.get("categoria").get("id"), categoriaId));
            if (status != null) p.add(cb.equal(root.get("status"), status));
            return cb.and(p.toArray(Predicate[]::new));
        };
        Page<Prato> page = pratoRepository.findAll(spec, pageable);
        // carrega as fichas da pagina inteira em UMA consulta para calcular os custos
        Map<Long, FichaTecnica> fichas = fichaRepository.findByPratoIdIn(page.map(Prato::getId).getContent()).stream()
                .collect(Collectors.toMap(f -> f.getPrato().getId(), Function.identity()));
        return page.map(p -> paraResponse(p, fichas.get(p.getId())));
    }

    @Transactional(readOnly = true)
    public PratoDTO.Response buscar(Long id) {
        Prato p = buscarEntidade(id);
        return paraResponse(p, fichaRepository.findByPratoId(id).orElse(null));
    }

    @Transactional
    public PratoDTO.Response criar(PratoDTO.Request req) {
        Prato p = new Prato();
        preencher(p, req);
        if (p.getStatus() == StatusPrato.ATIVO) {
            throw new RegraNegocioException("Cadastre a ficha tecnica antes de ativar o prato (RN01). "
                    + "Salve o prato como INATIVO, monte a ficha e depois ative.");
        }
        return paraResponse(pratoRepository.save(p), null);
    }

    @Transactional
    public PratoDTO.Response atualizar(Long id, PratoDTO.Request req) {
        Prato p = buscarEntidade(id);
        preencher(p, req);
        FichaTecnica ficha = fichaRepository.findByPratoId(id).orElse(null);
        // RN01: prato so fica ATIVO com ficha tecnica de pelo menos 1 ingrediente
        if (p.getStatus() == StatusPrato.ATIVO && (ficha == null || ficha.getItens().isEmpty())) {
            throw new RegraNegocioException("Prato so pode ficar ATIVO se tiver ficha tecnica com pelo menos 1 ingrediente");
        }
        return paraResponse(p, ficha);
    }

    /** RN06: DELETE apenas inativa. */
    @Transactional
    public void desativar(Long id) {
        buscarEntidade(id).setStatus(StatusPrato.INATIVO);
    }

    /** GET /api/admin/pratos/{id}/custo: custo calculado + food cost. */
    @Transactional(readOnly = true)
    public FichaTecnicaDTO.Response custo(Long id) {
        return fichaService.buscar(id);
    }

    // ================================================================ auxiliares

    private void preencher(Prato p, PratoDTO.Request req) {
        Categoria categoria = categoriaService.buscarEntidade(req.categoriaId());
        p.setCategoria(categoria);
        p.setNome(req.nome().trim());
        p.setDescricao(req.descricao());
        p.setFotoUrl(req.fotoUrl());
        p.setPrecoVenda(req.precoVenda());
        p.setTempoPreparoMin(req.tempoPreparoMin());
        if (req.status() != null) p.setStatus(req.status());
    }

    private PratoDTO.Response paraResponse(Prato p, FichaTecnica ficha) {
        boolean temFicha = ficha != null && !ficha.getItens().isEmpty();
        BigDecimal custo = temFicha ? fichaService.calcularCustoPorcao(ficha).setScale(2, RoundingMode.HALF_UP) : null;
        BigDecimal fc = temFicha ? FichaTecnicaService.foodCost(custo, p.getPrecoVenda()) : null;
        return new PratoDTO.Response(p.getId(), p.getNome(), p.getDescricao(), p.getFotoUrl(), p.getPrecoVenda(),
                p.getTempoPreparoMin(), p.getStatus(), p.getCategoria().getId(), p.getCategoria().getNome(),
                temFicha, custo, fc, fc != null ? FichaTecnicaService.cor(fc) : null, p.getCreatedAt());
    }

    private Prato buscarEntidade(Long id) {
        return pratoRepository.findWithCategoriaById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Prato", id));
    }
}
