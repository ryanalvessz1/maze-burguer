package br.unasp.comanda;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

import java.util.TimeZone;

// A autenticacao e 100% via JWT (JwtAuthFilter), entao o usuario padrao do Spring e desligado.
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class ComandaApplication {

    public static void main(String[] args) {
        // Servidores em nuvem rodam em UTC; o "faturamento do dia" precisa do fuso de Sao Paulo.
        TimeZone.setDefault(TimeZone.getTimeZone("America/Sao_Paulo"));
        SpringApplication.run(ComandaApplication.class, args);
    }
}
