package br.unasp.comanda.security;

import br.unasp.comanda.entity.StatusRegistro;
import br.unasp.comanda.repository.UsuarioRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Executa em toda requisicao: le o header "Authorization: Bearer <token>",
 * valida o JWT e registra o usuario no contexto do Spring Security.
 * O perfil vira a authority ROLE_<PERFIL>, usada pelo @PreAuthorize.
 */
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UsuarioRepository usuarioRepository;

    public JwtAuthFilter(JwtService jwtService, UsuarioRepository usuarioRepository) {
        this.jwtService = jwtService;
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            jwtService.validarERetornarId(header.substring(7))
                    .flatMap(usuarioRepository::findById)
                    .filter(u -> u.getStatus() == StatusRegistro.ATIVO) // usuario desativado perde o acesso
                    .ifPresent(u -> {
                        var principal = new UsuarioLogado(u.getId(), u.getEmail(), u.getNome(), u.getPerfil());
                        var auth = new UsernamePasswordAuthenticationToken(principal, null,
                                List.of(new SimpleGrantedAuthority("ROLE_" + u.getPerfil().name())));
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    });
        }
        chain.doFilter(request, response);
    }
}
