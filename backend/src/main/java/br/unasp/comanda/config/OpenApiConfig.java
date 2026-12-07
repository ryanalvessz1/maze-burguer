package br.unasp.comanda.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Swagger (RNF11) em /swagger-ui.html. Adiciona o botao "Authorize" para colar o JWT.
 * Como usar: POST /api/auth/login -> copiar o "token" -> Authorize -> colar.
 */
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI openAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Comanda Digital API")
                        .version("1.0")
                        .description("API do sistema de pedidos para Dark Kitchen. "
                                + "Faca login em /api/auth/login (admin@email.com / senha123), "
                                + "copie o token e clique em Authorize."))
                .components(new Components().addSecuritySchemes("bearer-jwt",
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList("bearer-jwt"));
    }
}
