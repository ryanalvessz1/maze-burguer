package br.unasp.comanda.config;

import br.unasp.comanda.exception.ErroResponse;
import br.unasp.comanda.security.JwtAuthFilter;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * Configuracao do Spring Security:
 *  - API stateless (sem sessao), autenticacao por JWT
 *  - rotas publicas: login, cadastro, cardapio e Swagger
 *  - todo o resto exige token; a permissao por perfil e feita com @PreAuthorize nos controllers
 */
@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private static final String[] ROTAS_PUBLICAS = {
            "/api/auth/login", "/api/auth/register",
            "/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**",
            "/actuator/health", "/error"
    };

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, JwtAuthFilter jwtAuthFilter, ObjectMapper mapper) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> {}) // usa o CorsConfigurationSource do CorsConfig
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(ROTAS_PUBLICAS).permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/cardapio", "/api/cardapio/**").permitAll()
                        .requestMatchers("/", "/api").permitAll()
                        .anyRequest().authenticated())
                .exceptionHandling(ex -> ex
                        // 401: sem token ou token invalido/expirado
                        .authenticationEntryPoint((req, res, e) -> escreverErro(mapper, res, 401, "Unauthorized",
                                "Token ausente, invalido ou expirado. Faca login novamente.", req.getRequestURI()))
                        // 403: autenticado, mas sem permissao
                        .accessDeniedHandler((req, res, e) -> escreverErro(mapper, res, 403, "Forbidden",
                                "Seu perfil nao tem permissao para esta operacao", req.getRequestURI())))
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    /** BCrypt para as senhas (RF-004 / RNF01). */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    private static void escreverErro(ObjectMapper mapper, HttpServletResponse res, int status, String erro,
                                     String msg, String path) throws java.io.IOException {
        res.setStatus(status);
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setCharacterEncoding("UTF-8");
        mapper.writeValue(res.getOutputStream(), ErroResponse.of(status, erro, msg, path));
    }
}
