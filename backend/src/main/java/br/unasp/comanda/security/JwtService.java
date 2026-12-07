package br.unasp.comanda.security;

import br.unasp.comanda.entity.Usuario;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.Optional;

/**
 * Gera e valida tokens JWT (RF-038 / RNF02).
 * A chave vem da variavel de ambiente JWT_SECRET (RNF12). Expiracao padrao: 8 horas.
 */
@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);

    private final SecretKey chave;
    private final long expiracaoHoras;

    public JwtService(@Value("${app.jwt.secret:}") String segredo,
                      @Value("${app.jwt.expiracao-horas:8}") long expiracaoHoras) {
        if (segredo == null || segredo.isBlank()) {
            // Sem JWT_SECRET (ambiente local): gera uma chave aleatoria a cada inicializacao.
            byte[] aleatorio = new byte[48];
            new SecureRandom().nextBytes(aleatorio);
            segredo = Base64.getEncoder().encodeToString(aleatorio);
            log.warn("JWT_SECRET nao definido: usando chave temporaria. Defina JWT_SECRET em producao!");
        }
        if (segredo.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET precisa ter pelo menos 32 caracteres");
        }
        this.chave = Keys.hmacShaKeyFor(segredo.getBytes(StandardCharsets.UTF_8));
        this.expiracaoHoras = expiracaoHoras;
    }

    public String gerarToken(Usuario usuario) {
        Instant agora = Instant.now();
        return Jwts.builder()
                .subject(usuario.getEmail())
                .claim("id", usuario.getId())
                .claim("nome", usuario.getNome())
                .claim("role", usuario.getPerfil().name())   // perfil no payload
                .issuedAt(Date.from(agora))
                .expiration(Date.from(getExpiracao(agora)))
                .signWith(chave)
                .compact();
    }

    public Instant getExpiracao(Instant emissao) {
        return emissao.plusSeconds(expiracaoHoras * 3600);
    }

    /** Retorna o id do usuario se o token for valido (assinatura ok e nao expirado). */
    public Optional<Long> validarERetornarId(String token) {
        try {
            Claims claims = Jwts.parser().verifyWith(chave).build().parseSignedClaims(token).getPayload();
            return Optional.of(claims.get("id", Long.class));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
