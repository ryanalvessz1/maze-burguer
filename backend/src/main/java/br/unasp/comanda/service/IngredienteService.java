package br.unasp.comanda.service;

import br.unasp.comanda.dto.IngredienteDTO;
import br.unasp.comanda.entity.Ingrediente;
import br.unasp.comanda.entity.StatusRegistro;
import br.unasp.comanda.exception.ConflitoException;
import br.unasp.comanda.exception.RecursoNaoEncontradoException;
import br.unasp.comanda.repository.IngredienteRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** CRUD de ingredientes (RF-027). O saldo vem das movimentacoes de estoque. */
@Service
public class IngredienteService {

    private final IngredienteRepository repository;
    private final EstoqueService estoqueService;

    public IngredienteService(IngredienteRepository repository, EstoqueService estoqueService) {
        this.repository = repository;
        this.estoqueService = estoqueService;
    }

    @Transactional(readOnly = true)
    public Page<IngredienteDTO.Response> listar(String nome, StatusRegistro status, Pageable pageable) {
        Specification<Ingrediente> spec = (root, q, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (status != null) p.add(cb.equal(root.get("status"), status));
            if (nome != null && !nome.isBlank()) {
                String like = "%" + nome.toLowerCase() + "%";
                p.add(cb.or(cb.like(cb.lower(root.get("nome")), like), cb.like(cb.lower(root.get("sku")), like)));
            }
            return cb.and(p.toArray(Predicate[]::new));
        };
        Map<Long, BigDecimal> saldos = estoqueService.saldos();
        return repository.findAll(spec, pageable).map(i -> paraResponse(i, saldos.getOrDefault(i.getId(), BigDecimal.ZERO)));
    }

    @Transactional(readOnly = true)
    public IngredienteDTO.Response buscar(Long id) {
        return paraResponse(buscarEntidade(id), estoqueService.saldo(id));
    }

    @Transactional
    public IngredienteDTO.Response criar(IngredienteDTO.Request req) {
        if (repository.existsBySkuIgnoreCase(req.sku().trim())) {
            throw new ConflitoException("Ja existe um ingrediente com o SKU " + req.sku());
        }
        Ingrediente i = new Ingrediente();
        preencher(i, req);
        return paraResponse(repository.save(i), BigDecimal.ZERO);
    }

    @Transactional
    public IngredienteDTO.Response atualizar(Long id, IngredienteDTO.Request req) {
        Ingrediente i = buscarEntidade(id);
        if (repository.existsBySkuIgnoreCaseAndIdNot(req.sku().trim(), id)) {
            throw new ConflitoException("Ja existe um ingrediente com o SKU " + req.sku());
        }
        preencher(i, req);
        return paraResponse(i, estoqueService.saldo(id));
    }

    @Transactional
    public void desativar(Long id) {
        buscarEntidade(id).setStatus(StatusRegistro.INATIVO);
    }

    private void preencher(Ingrediente i, IngredienteDTO.Request req) {
        i.setNome(req.nome().trim());
        i.setSku(req.sku().trim().toUpperCase());
        i.setUnidadePadrao(req.unidadePadrao());
        i.setEstoqueMinimo(req.estoqueMinimo());
        i.setCustoUnitario(req.custoUnitario());
        if (req.status() != null) i.setStatus(req.status());
    }

    private IngredienteDTO.Response paraResponse(Ingrediente i, BigDecimal saldo) {
        return new IngredienteDTO.Response(i.getId(), i.getNome(), i.getSku(), i.getUnidadePadrao(), i.getEstoqueMinimo(),
                i.getCustoUnitario(), i.getStatus(), saldo, saldo.compareTo(i.getEstoqueMinimo()) < 0, i.getCreatedAt());
    }

    public Ingrediente buscarEntidade(Long id) {
        return repository.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Ingrediente", id));
    }
}
