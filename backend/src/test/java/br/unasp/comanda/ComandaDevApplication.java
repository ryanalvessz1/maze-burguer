package br.unasp.comanda;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;

import javax.sql.DataSource;
import java.io.IOException;

/**
 * Modo desenvolvimento SEM precisar instalar PostgreSQL:
 *   ./mvnw spring-boot:test-run
 * Sobe um PostgreSQL 17 embutido (porta 54329), o Flyway cria as tabelas + seed e a API fica em http://localhost:8080.
 * Os dados somem quando a aplicacao para. Em producao usa-se o application.properties normal (variaveis de ambiente).
 */
public class ComandaDevApplication {

    public static void main(String[] args) {
        SpringApplication.from(ComandaApplication::main).with(BancoEmbutido.class).run(args);
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class BancoEmbutido {
        @Bean(destroyMethod = "close")
        EmbeddedPostgres embeddedPostgres() throws IOException {
            return EmbeddedPostgres.builder().setPort(54329).start();
        }

        @Bean
        DataSource dataSource(EmbeddedPostgres pg) {
            return pg.getPostgresDatabase();
        }
    }
}
