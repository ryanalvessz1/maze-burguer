package br.unasp.comanda.service;

import br.unasp.comanda.dto.UsuarioDTO;
import br.unasp.comanda.entity.Perfil;
import br.unasp.comanda.entity.StatusRegistro;
import br.unasp.comanda.entity.Usuario;
import br.unasp.comanda.exception.ConflitoException;
import br.unasp.comanda.exception.RecursoNaoEncontradoException;
import br.unasp.comanda.exception.RegraNegocioException;
import br.unasp.comanda.repository.UsuarioRepository;
import br.unasp.comanda.security.UsuarioLogado;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

/** Gestao de usuarios internos pelo ADMIN (RF-041, RN06, RN10). */
@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public Page<UsuarioDTO.Response> listar(Perfil perfil, String nome, StatusRegistro status, Pageable pageable) {
        Specification<Usuario> spec = (root, q, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (perfil != null) p.add(cb.equal(root.get("perfil"), perfil));
            else p.add(cb.notEqual(root.get("perfil"), Perfil.CLIENTE)); // padrao: so usuarios internos
            if (status != null) p.add(cb.equal(root.get("status"), status));
            if (nome != null && !nome.isBlank()) {
                String like = "%" + nome.toLowerCase() + "%";
                p.add(cb.or(cb.like(cb.lower(root.get("nome")), like), cb.like(cb.lower(root.get("email")), like)));
            }
            return cb.and(p.toArray(Predicate[]::new));
        };
        return usuarioRepository.findAll(spec, pageable).map(UsuarioDTO.Response::de);
    }

    @Transactional(readOnly = true)
    public UsuarioDTO.Response buscar(Long id) {
        return UsuarioDTO.Response.de(buscarEntidade(id));
    }

    @Transactional
    public UsuarioDTO.Response criar(UsuarioDTO.CriarRequest req) {
        if (req.perfil() == Perfil.CLIENTE) {
            throw new RegraNegocioException("Clientes se cadastram pelo site (POST /api/auth/register)");
        }
        String email = req.email().trim().toLowerCase();
        if (usuarioRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflitoException("Ja existe um usuario com o email " + email);
        }
        Usuario u = new Usuario();
        u.setNome(req.nome().trim());
        u.setEmail(email);
        u.setSenhaHash(passwordEncoder.encode(req.senha()));
        u.setPerfil(req.perfil());
        u.setTelefone(req.telefone());
        return UsuarioDTO.Response.de(usuarioRepository.save(u));
    }

    @Transactional
    public UsuarioDTO.Response atualizar(Long id, UsuarioDTO.AtualizarRequest req, UsuarioLogado logado) {
        Usuario u = buscarEntidade(id);
        String email = req.email().trim().toLowerCase();
        if (usuarioRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new ConflitoException("Ja existe um usuario com o email " + email);
        }
        if (id.equals(logado.id()) && (req.perfil() != Perfil.ADMIN || req.status() == StatusRegistro.INATIVO)) {
            throw new RegraNegocioException("Voce nao pode remover o seu proprio acesso de ADMIN");
        }
        if (u.getPerfil() != Perfil.CLIENTE && req.perfil() == Perfil.CLIENTE) {
            throw new RegraNegocioException("Usuario interno nao pode virar CLIENTE");
        }
        u.setNome(req.nome().trim());
        u.setEmail(email);
        u.setPerfil(req.perfil());
        u.setTelefone(req.telefone());
        if (req.status() != null) u.setStatus(req.status());
        if (req.senha() != null && !req.senha().isBlank()) {
            u.setSenhaHash(passwordEncoder.encode(req.senha()));
        }
        return UsuarioDTO.Response.de(usuarioRepository.saveAndFlush(u));
    }

    /** RN06: exclusao logica. */
    @Transactional
    public void desativar(Long id, UsuarioLogado logado) {
        if (id.equals(logado.id())) {
            throw new RegraNegocioException("Voce nao pode desativar a si mesmo");
        }
        buscarEntidade(id).setStatus(StatusRegistro.INATIVO);
    }

    private Usuario buscarEntidade(Long id) {
        return usuarioRepository.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Usuario", id));
    }
}
