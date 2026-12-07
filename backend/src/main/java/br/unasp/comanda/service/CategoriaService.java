package br.unasp.comanda.service;

import br.unasp.comanda.dto.CategoriaDTO;
import br.unasp.comanda.entity.Categoria;
import br.unasp.comanda.entity.StatusRegistro;
import br.unasp.comanda.exception.RecursoNaoEncontradoException;
import br.unasp.comanda.repository.CategoriaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** CRUD de categorias (RF-009). DELETE = desativar (RN06). */
@Service
public class CategoriaService {

    private final CategoriaRepository repository;

    public CategoriaService(CategoriaRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public Page<CategoriaDTO.Response> listar(StatusRegistro status, Pageable pageable) {
        Page<Categoria> page = status == null ? repository.findAll(pageable) : repository.findByStatus(status, pageable);
        return page.map(CategoriaDTO.Response::de);
    }

    @Transactional(readOnly = true)
    public CategoriaDTO.Response buscar(Long id) {
        return CategoriaDTO.Response.de(buscarEntidade(id));
    }

    @Transactional
    public CategoriaDTO.Response criar(CategoriaDTO.Request req) {
        Categoria c = new Categoria();
        preencher(c, req);
        return CategoriaDTO.Response.de(repository.save(c));
    }

    @Transactional
    public CategoriaDTO.Response atualizar(Long id, CategoriaDTO.Request req) {
        Categoria c = buscarEntidade(id);
        preencher(c, req);
        return CategoriaDTO.Response.de(c);
    }

    @Transactional
    public void desativar(Long id) {
        buscarEntidade(id).setStatus(StatusRegistro.INATIVO);
    }

    private void preencher(Categoria c, CategoriaDTO.Request req) {
        c.setNome(req.nome().trim());
        c.setDescricao(req.descricao());
        c.setOrdem(req.ordem() != null ? req.ordem() : 0);
        if (req.status() != null) c.setStatus(req.status());
    }

    public Categoria buscarEntidade(Long id) {
        return repository.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Categoria", id));
    }
}
