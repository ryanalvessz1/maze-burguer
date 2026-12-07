package br.unasp.comanda.service;

import br.unasp.comanda.dto.FornecedorDTO;
import br.unasp.comanda.entity.*;
import br.unasp.comanda.exception.ConflitoException;
import br.unasp.comanda.exception.RecursoNaoEncontradoException;
import br.unasp.comanda.repository.FornecedorProdutoRepository;
import br.unasp.comanda.repository.FornecedorRepository;
import br.unasp.comanda.repository.PrecoHistoricoRepository;
import br.unasp.comanda.validation.CnpjValidator;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Fornecedores, catalogo, cotacao comparativa e historico de precos (RF-021, RF-022, RF-023, RF-026). */
@Service
public class FornecedorService {

    private final FornecedorRepository fornecedorRepository;
    private final FornecedorProdutoRepository produtoRepository;
    private final PrecoHistoricoRepository historicoRepository;
    private final IngredienteService ingredienteService;

    public FornecedorService(FornecedorRepository fornecedorRepository, FornecedorProdutoRepository produtoRepository,
                             PrecoHistoricoRepository historicoRepository, IngredienteService ingredienteService) {
        this.fornecedorRepository = fornecedorRepository;
        this.produtoRepository = produtoRepository;
        this.historicoRepository = historicoRepository;
        this.ingredienteService = ingredienteService;
    }

    // ================================================================ CRUD fornecedor

    @Transactional(readOnly = true)
    public Page<FornecedorDTO.Response> listar(String busca, StatusRegistro status, Pageable pageable) {
        Specification<Fornecedor> spec = (root, q, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (status != null) p.add(cb.equal(root.get("status"), status));
            if (busca != null && !busca.isBlank()) {
                String like = "%" + busca.toLowerCase() + "%";
                p.add(cb.or(cb.like(cb.lower(root.get("razaoSocial")), like),
                        cb.like(root.get("cnpj"), "%" + CnpjValidator.somenteDigitos(busca) + "%")));
            }
            return cb.and(p.toArray(Predicate[]::new));
        };
        return fornecedorRepository.findAll(spec, pageable).map(FornecedorDTO.Response::de);
    }

    @Transactional(readOnly = true)
    public FornecedorDTO.Response buscar(Long id) {
        return FornecedorDTO.Response.de(buscarEntidade(id));
    }

    @Transactional
    public FornecedorDTO.Response criar(FornecedorDTO.Request req) {
        String cnpj = CnpjValidator.somenteDigitos(req.cnpj());
        if (fornecedorRepository.existsByCnpj(cnpj)) {
            throw new ConflitoException("Ja existe um fornecedor com o CNPJ " + req.cnpj());
        }
        Fornecedor f = new Fornecedor();
        preencher(f, req, cnpj);
        return FornecedorDTO.Response.de(fornecedorRepository.save(f));
    }

    @Transactional
    public FornecedorDTO.Response atualizar(Long id, FornecedorDTO.Request req) {
        Fornecedor f = buscarEntidade(id);
        String cnpj = CnpjValidator.somenteDigitos(req.cnpj());
        if (fornecedorRepository.existsByCnpjAndIdNot(cnpj, id)) {
            throw new ConflitoException("Ja existe um fornecedor com o CNPJ " + req.cnpj());
        }
        preencher(f, req, cnpj);
        return FornecedorDTO.Response.de(f);
    }

    @Transactional
    public void desativar(Long id) {
        buscarEntidade(id).setStatus(StatusRegistro.INATIVO);
    }

    private void preencher(Fornecedor f, FornecedorDTO.Request req, String cnpj) {
        f.setRazaoSocial(req.razaoSocial().trim());
        f.setCnpj(cnpj);
        f.setTelefone(req.telefone());
        f.setEmail(req.email());
        f.setCategorias(req.categorias());
        if (req.status() != null) f.setStatus(req.status());
    }

    // ================================================================ catalogo (RF-022)

    @Transactional(readOnly = true)
    public Page<FornecedorDTO.ProdutoResponse> listarProdutos(Long fornecedorId, Pageable pageable) {
        buscarEntidade(fornecedorId);
        return produtoRepository.findByFornecedorIdAndStatus(fornecedorId, StatusRegistro.ATIVO, pageable)
                .map(FornecedorDTO.ProdutoResponse::de);
    }

    /** Vincula um ingrediente ao fornecedor. Se ja existir, atualiza o preco. */
    @Transactional
    public FornecedorDTO.ProdutoResponse salvarProduto(Long fornecedorId, FornecedorDTO.ProdutoRequest req) {
        Fornecedor f = buscarEntidade(fornecedorId);
        Ingrediente ing = ingredienteService.buscarEntidade(req.ingredienteId());
        if (!req.unidadeVenda().compativelCom(ing.getUnidadePadrao())) {
            throw new br.unasp.comanda.exception.RegraNegocioException("Unidade de venda " + req.unidadeVenda()
                    + " incompativel com " + ing.getNome() + " (" + ing.getUnidadePadrao() + ")");
        }
        FornecedorProduto fp = produtoRepository.findByFornecedorIdAndIngredienteId(fornecedorId, ing.getId())
                .orElseGet(FornecedorProduto::new);
        boolean precoMudou = fp.getPreco() == null || fp.getPreco().compareTo(req.preco()) != 0;
        fp.setFornecedor(f);
        fp.setIngrediente(ing);
        fp.setPreco(req.preco());
        fp.setUnidadeVenda(req.unidadeVenda());
        fp.setStatus(StatusRegistro.ATIVO);
        produtoRepository.save(fp);
        if (precoMudou) {
            registrarPreco(f, ing, precoNaUnidadePadrao(fp));
        }
        return FornecedorDTO.ProdutoResponse.de(fp);
    }

    @Transactional
    public FornecedorDTO.ProdutoResponse atualizarProduto(Long fornecedorId, Long produtoId, FornecedorDTO.ProdutoRequest req) {
        FornecedorProduto fp = buscarProduto(fornecedorId, produtoId);
        if (!fp.getIngrediente().getId().equals(req.ingredienteId())) {
            throw new br.unasp.comanda.exception.RegraNegocioException("Nao e possivel trocar o ingrediente de um item do catalogo");
        }
        return salvarProduto(fornecedorId, req);
    }

    @Transactional
    public void removerProduto(Long fornecedorId, Long produtoId) {
        buscarProduto(fornecedorId, produtoId).setStatus(StatusRegistro.INATIVO);
    }

    // ================================================================ cotacao e historico

    /** RF-023: todos os fornecedores do ingrediente, do mais barato para o mais caro. */
    @Transactional(readOnly = true)
    public FornecedorDTO.CotacaoResponse cotacao(Long ingredienteId) {
        Ingrediente ing = ingredienteService.buscarEntidade(ingredienteId);
        List<FornecedorProduto> lista = produtoRepository.findCotacao(ingredienteId).stream()
                .sorted(Comparator.comparing(this::precoNaUnidadePadrao)).toList();

        BigDecimal menor = lista.isEmpty() ? null : precoNaUnidadePadrao(lista.get(0));
        List<FornecedorDTO.OfertaResponse> ofertas = lista.stream().map(fp -> {
            BigDecimal normalizado = precoNaUnidadePadrao(fp);
            BigDecimal diferenca = normalizado.subtract(menor).multiply(new BigDecimal("100"))
                    .divide(menor, 1, RoundingMode.HALF_UP);
            return new FornecedorDTO.OfertaResponse(fp.getFornecedor().getId(), fp.getFornecedor().getRazaoSocial(),
                    fp.getPreco(), fp.getUnidadeVenda(), normalizado, diferenca, normalizado.compareTo(menor) == 0);
        }).toList();
        return new FornecedorDTO.CotacaoResponse(ing.getId(), ing.getNome(), ing.getUnidadePadrao(), ing.getCustoUnitario(), ofertas);
    }

    /** RF-026: pontos para o grafico de evolucao de precos. */
    @Transactional(readOnly = true)
    public List<FornecedorDTO.PrecoHistoricoResponse> historicoPrecos(Long ingredienteId) {
        ingredienteService.buscarEntidade(ingredienteId);
        return historicoRepository.findByIngredienteIdOrderByCreatedAtAsc(ingredienteId).stream()
                .map(h -> new FornecedorDTO.PrecoHistoricoResponse(h.getFornecedor().getId(),
                        h.getFornecedor().getRazaoSocial(), h.getPreco(), h.getCreatedAt()))
                .toList();
    }

    @Transactional
    public void registrarPreco(Fornecedor f, Ingrediente ing, BigDecimal preco) {
        PrecoHistorico h = new PrecoHistorico();
        h.setFornecedor(f);
        h.setIngrediente(ing);
        h.setPreco(preco);
        historicoRepository.save(h);
    }

    /**
     * Converte o preco do fornecedor para a unidade padrao do ingrediente.
     * Ex: R$ 45,00/KG para um ingrediente em G = 45 x 0,001 = R$ 0,045/g.
     */
    public BigDecimal precoNaUnidadePadrao(FornecedorProduto fp) {
        Unidade padrao = fp.getIngrediente().getUnidadePadrao();
        BigDecimal umaUnidadePadraoNaUnidadeVenda = padrao.converter(BigDecimal.ONE, fp.getUnidadeVenda());
        return fp.getPreco().multiply(umaUnidadePadraoNaUnidadeVenda).setScale(4, RoundingMode.HALF_UP);
    }

    public FornecedorProduto produtoDoCatalogo(Long fornecedorId, Long ingredienteId) {
        return produtoRepository.findByFornecedorIdAndIngredienteId(fornecedorId, ingredienteId)
                .filter(fp -> fp.getStatus() == StatusRegistro.ATIVO).orElse(null);
    }

    public Fornecedor buscarEntidade(Long id) {
        return fornecedorRepository.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Fornecedor", id));
    }

    private FornecedorProduto buscarProduto(Long fornecedorId, Long produtoId) {
        return produtoRepository.findById(produtoId)
                .filter(fp -> fp.getFornecedor().getId().equals(fornecedorId))
                .orElseThrow(() -> new RecursoNaoEncontradoException("Produto do catalogo", produtoId));
    }
}
