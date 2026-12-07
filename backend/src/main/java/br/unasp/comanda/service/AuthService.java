package br.unasp.comanda.service;

import br.unasp.comanda.dto.AuthDTO;
import br.unasp.comanda.dto.UsuarioDTO;
import br.unasp.comanda.entity.Perfil;
import br.unasp.comanda.entity.StatusRegistro;
import br.unasp.comanda.entity.Usuario;
import br.unasp.comanda.exception.ConflitoException;
import br.unasp.comanda.exception.RecursoNaoEncontradoException;
import br.unasp.comanda.repository.UsuarioRepository;
import br.unasp.comanda.security.JwtService;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;

/** Login, cadastro publico e perfil do usuario logado (RF-004, RF-005, RF-038, RF-039, RN10). */
@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public AuthDTO.AuthResponse login(AuthDTO.LoginRequest req) {
        Usuario u = usuarioRepository.findByEmailIgnoreCase(req.email().trim())
                .filter(x -> x.getStatus() == StatusRegistro.ATIVO)
                .filter(x -> passwordEncoder.matches(req.senha(), x.getSenhaHash()))
                // mesma mensagem para email inexistente e senha errada (nao revela quais emails existem)
                .orElseThrow(() -> new BadCredentialsException("credenciais invalidas"));
        return gerarResposta(u);
    }

    /** Cadastro publico: sempre perfil CLIENTE (RF-039). Email duplicado = 409 (RN10). */
    @Transactional
    public AuthDTO.AuthResponse registrar(AuthDTO.RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (usuarioRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflitoException("Ja existe uma conta com o email " + email);
        }
        Usuario u = new Usuario();
        u.setNome(req.nome().trim());
        u.setEmail(email);
        u.setSenhaHash(passwordEncoder.encode(req.senha())); // BCrypt
        u.setPerfil(Perfil.CLIENTE);
        u.setTelefone(req.telefone());
        u.setEndereco(req.endereco());
        return gerarResposta(usuarioRepository.save(u));
    }

    @Transactional(readOnly = true)
    public UsuarioDTO.Response me(Long id) {
        return UsuarioDTO.Response.de(buscar(id));
    }

    @Transactional
    public UsuarioDTO.Response atualizarPerfil(Long id, AuthDTO.AtualizarPerfilRequest req) {
        Usuario u = buscar(id);
        u.setNome(req.nome().trim());
        u.setTelefone(req.telefone());
        u.setEndereco(req.endereco());
        return UsuarioDTO.Response.de(usuarioRepository.saveAndFlush(u));
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Usuario", id));
    }

    private AuthDTO.AuthResponse gerarResposta(Usuario u) {
        String token = jwtService.gerarToken(u);
        LocalDateTime expira = LocalDateTime.ofInstant(jwtService.getExpiracao(Instant.now()), ZoneId.systemDefault());
        return new AuthDTO.AuthResponse(token, "Bearer", expira, UsuarioDTO.Response.de(u));
    }
}
