package br.unasp.comanda;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultMatcher;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static io.zonky.test.db.AutoConfigureEmbeddedDatabase.DatabaseProvider.ZONKY;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Teste de ponta a ponta da API contra um PostgreSQL REAL (embutido, sobe so durante o teste).
 * Roda as migrations do Flyway (V1 + V2 seed) e exercita os fluxos do SRS via HTTP.
 */
@SpringBootTest
@AutoConfigureMockMvc
@AutoConfigureEmbeddedDatabase(provider = ZONKY)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class ComandaApiIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;

    String admin, gerente, cozinheiro, cliente;
    long pedidoId;

    @BeforeAll
    void login() throws Exception {
        admin = token("admin@email.com");
        gerente = token("gerente@email.com");
        cozinheiro = token("cozinheiro@email.com");
        cliente = token("cliente@email.com");
    }

    // ------------------------------------------------------------------ autenticacao e RBAC

    @Test @Order(1)
    void loginRetornaJwtComPerfilESemSenha() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@email.com\",\"senha\":\"senha123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.usuario.perfil").value("ADMIN"))
                .andExpect(jsonPath("$.usuario.senhaHash").doesNotExist())
                .andExpect(jsonPath("$.usuario.senha").doesNotExist());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@email.com\",\"senha\":\"errada\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test @Order(2)
    void cadastroPublicoCriaClienteEEmailDuplicadoDa409() throws Exception {
        String body = """
                {"nome":"Maria","email":"maria@teste.com","senha":"abc123","telefone":"11999999999","endereco":"Rua A, 1"}""";
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.usuario.perfil").value("CLIENTE"));
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict());
    }

    @Test @Order(3)
    void permissoesPorPerfil() throws Exception {
        mvc.perform(get("/api/admin/pedidos")).andExpect(status().isUnauthorized());              // sem token
        mvc.perform(auth(get("/api/admin/pedidos"), cliente)).andExpect(status().isForbidden());  // cliente no admin
        mvc.perform(auth(get("/api/admin/fornecedores"), cozinheiro)).andExpect(status().isForbidden());
        mvc.perform(auth(get("/api/admin/pedidos"), cozinheiro)).andExpect(status().isOk());
        mvc.perform(auth(get("/api/admin/usuarios"), gerente)).andExpect(status().isForbidden());
        mvc.perform(auth(get("/api/admin/usuarios"), admin)).andExpect(status().isOk());
        mvc.perform(auth(post("/api/pedidos").contentType(MediaType.APPLICATION_JSON).content("""
                {"itens":[{"pratoId":1,"quantidade":1}],"enderecoEntrega":"Rua X","formaPagamento":"PIX"}"""), admin))
                .andExpect(status().isForbidden());
    }

    // ------------------------------------------------------------------ cardapio e ficha tecnica

    @Test @Order(10)
    void cardapioPublicoSoMostraAtivos() throws Exception {
        mvc.perform(get("/api/cardapio"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page.totalElements").value(8));
        mvc.perform(get("/api/cardapio").param("categoriaId", "2"))
                .andExpect(jsonPath("$.page.totalElements").value(2));
        mvc.perform(get("/api/cardapio/1")).andExpect(status().isOk())
                .andExpect(jsonPath("$.tempoPreparoMin").value(20));
    }

    @Test @Order(13)
    void custoDoHamburguerBateComOExemploDoSrs() throws Exception {
        mvc.perform(auth(get("/api/admin/pratos/1/custo"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.custoPorcao").value(15.30))
                .andExpect(jsonPath("$.foodCost").value(38.3))
                .andExpect(jsonPath("$.foodCostCor").value("VERMELHO"))
                .andExpect(jsonPath("$.alerta").isNotEmpty());
        // Maze Frango: food cost verde
        mvc.perform(auth(get("/api/admin/pratos/3/custo"), admin))
                .andExpect(jsonPath("$.foodCostCor").value("VERDE"));
    }

    @Test @Order(11)
    void simulacaoDeCustoEmTempoRealNaoPrecisaDePratoSalvo() throws Exception {
        mvc.perform(auth(post("/api/admin/pratos/simular-custo").param("precoVenda", "20").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                        {"rendimento":1,"itens":[{"ingredienteId":1,"quantidade":100,"unidade":"G","fatorCorrecao":1}]}"""), gerente))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.custoPorcao").value(4.50))
                .andExpect(jsonPath("$.foodCost").value(22.5))
                .andExpect(jsonPath("$.foodCostCor").value("VERDE"));
    }

    @Test @Order(12)
    void pratoSemFichaNaoPodeSerAtivadoEFatorMenorQue1EhRecusado() throws Exception {
        String prato = """
                {"categoriaId":1,"nome":"Teste","precoVenda":20,"tempoPreparoMin":10,"status":"INATIVO"}""";
        JsonNode criado = json(mvc.perform(auth(post("/api/admin/pratos").contentType(MediaType.APPLICATION_JSON)
                .content(prato), admin)).andExpect(status().isCreated()));
        long id = criado.get("id").asLong();

        mvc.perform(auth(put("/api/admin/pratos/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(prato.replace("INATIVO", "ATIVO")), admin))
                .andExpect(status().isUnprocessableEntity());   // RN01

        mvc.perform(auth(post("/api/admin/pratos/" + id + "/ficha").contentType(MediaType.APPLICATION_JSON).content("""
                        {"rendimento":1,"itens":[{"ingredienteId":1,"quantidade":100,"unidade":"G","fatorCorrecao":0.9}]}"""), admin))
                .andExpect(status().isBadRequest())             // RN08
                .andExpect(jsonPath("$.campos").exists());

        // ficha em KG para ingrediente em G: 0.1 kg = 100 g x R$0,045 = R$4,50
        mvc.perform(auth(post("/api/admin/pratos/" + id + "/ficha").contentType(MediaType.APPLICATION_JSON).content("""
                        {"rendimento":1,"modoPreparo":"Grelhar","itens":[{"ingredienteId":1,"quantidade":0.1,"unidade":"KG","fatorCorrecao":1}]}"""), admin))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.custoPorcao").value(4.50));

        mvc.perform(auth(put("/api/admin/pratos/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(prato.replace("INATIVO", "ATIVO")), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ATIVO"));

        // edita a ficha de novo (substitui os itens)
        mvc.perform(auth(put("/api/admin/pratos/" + id + "/ficha").contentType(MediaType.APPLICATION_JSON).content("""
                        {"rendimento":2,"itens":[{"ingredienteId":1,"quantidade":200,"unidade":"G","fatorCorrecao":1},
                                                 {"ingredienteId":2,"quantidade":2,"unidade":"UN","fatorCorrecao":1}]}"""), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itens.length()").value(2))
                .andExpect(jsonPath("$.custoPorcao").value(7.30));
    }

    // ------------------------------------------------------------------ pedido x estoque

    @Test @Order(20)
    void pedidoCompletoComBaixaEEstorno() throws Exception {
        assertThat(saldo(1)).isEqualByComparingTo("20000");

        JsonNode pedido = json(mvc.perform(auth(post("/api/pedidos").contentType(MediaType.APPLICATION_JSON).content("""
                {"itens":[{"pratoId":1,"quantidade":2,"observacoes":"sem cebola"},{"pratoId":7,"quantidade":1}],
                 "enderecoEntrega":"Rua das Flores, 123","formaPagamento":"PIX"}"""), cliente))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("RECEBIDO"))
                .andExpect(jsonPath("$.valorTotal").value(89.70)));
        pedidoId = pedido.get("id").asLong();

        // estoque so baixa ao CONFIRMAR
        assertThat(saldo(1)).isEqualByComparingTo("20000");

        // cozinheiro nao confirma (so EM_PREPARO/PRONTO)
        mudarStatus(cozinheiro, "CONFIRMADO", status().isForbidden());
        // nao pode pular etapas
        mudarStatus(gerente, "PRONTO", status().isUnprocessableEntity());

        mudarStatus(gerente, "CONFIRMADO", status().isOk());
        assertThat(saldo(1)).isEqualByComparingTo("19640");   // 2 x 180 g de blend

        mudarStatus(cozinheiro, "EM_PREPARO", status().isOk());

        // RN04: depois de EM_PREPARO o cozinheiro e o cliente nao cancelam
        cancelar("/api/admin/pedidos/" + pedidoId + "/cancelar", cozinheiro, status().isForbidden());
        cancelar("/api/pedidos/" + pedidoId + "/cancelar", cliente, status().isForbidden());
        // motivo obrigatorio
        mvc.perform(auth(patch("/api/admin/pedidos/" + pedidoId + "/cancelar").contentType(MediaType.APPLICATION_JSON)
                .content("{\"motivo\":\"\"}"), gerente)).andExpect(status().isBadRequest());

        cancelar("/api/admin/pedidos/" + pedidoId + "/cancelar", gerente, status().isOk());
        assertThat(saldo(1)).isEqualByComparingTo("20000");   // estorno devolveu

        mvc.perform(auth(get("/api/pedidos/" + pedidoId + "/status"), cliente))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELADO"))
                .andExpect(jsonPath("$.historico.length()").value(4));

        mvc.perform(auth(get("/api/admin/estoque/movimentacoes").param("tipo", "ESTORNO"), admin))
                .andExpect(jsonPath("$.page.totalElements").value(7));
    }

    @Test @Order(21)
    void pedidoSemEstoqueRetorna422DizendoOQueFalta() throws Exception {
        // Bacon: 800 g em estoque, Maze Bacon usa 50 g -> 17 unidades = 850 g
        mvc.perform(auth(post("/api/pedidos").contentType(MediaType.APPLICATION_JSON).content("""
                        {"itens":[{"pratoId":2,"quantidade":17}],"enderecoEntrega":"Rua X","formaPagamento":"PIX"}"""), cliente))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.detalhes[0]").value(org.hamcrest.Matchers.containsString("Bacon")));
    }

    @Test @Order(22)
    void clienteVeSoOsProprios() throws Exception {
        mvc.perform(auth(get("/api/pedidos/meus"), cliente))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(pedidoId));   // mais recente primeiro
        String outro = token("maria@teste.com");
        mvc.perform(auth(get("/api/pedidos/" + pedidoId), outro)).andExpect(status().isNotFound());
    }

    @Test @Order(23)
    void listaAdminComFiltrosEPaginacao() throws Exception {
        mvc.perform(auth(get("/api/admin/pedidos").param("status", "FINALIZADO").param("size", "5"), gerente))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(5))
                .andExpect(jsonPath("$.page.totalElements").value(13));
    }

    // ------------------------------------------------------------------ estoque manual e alertas

    @Test @Order(30)
    void perdaExigeMotivoValidoEAlertasListamCriticos() throws Exception {
        mvc.perform(auth(post("/api/admin/estoque/movimentacao").contentType(MediaType.APPLICATION_JSON).content("""
                        {"ingredienteId":4,"tipo":"SAIDA","quantidade":100,"motivo":"VENDA"}"""), admin))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(auth(post("/api/admin/estoque/movimentacao").contentType(MediaType.APPLICATION_JSON).content("""
                        {"ingredienteId":4,"tipo":"SAIDA","quantidade":100,"motivo":"DESPERDICIO","observacao":"Murchou"}"""), admin))
                .andExpect(status().isCreated());
        assertThat(saldo(4)).isEqualByComparingTo("3900");

        mvc.perform(auth(get("/api/admin/estoque/alertas"), gerente))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page.totalElements").value(2));   // bacon e refrigerante
    }

    // ------------------------------------------------------------------ fornecedores e compras

    @Test @Order(40)
    void fornecedorValidaCnpjECotacaoOrdenaPorPreco() throws Exception {
        mvc.perform(auth(post("/api/admin/fornecedores").contentType(MediaType.APPLICATION_JSON).content("""
                        {"razaoSocial":"Fake","cnpj":"11.111.111/1111-11"}"""), admin))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.cnpj").exists());
        mvc.perform(auth(post("/api/admin/fornecedores").contentType(MediaType.APPLICATION_JSON).content("""
                        {"razaoSocial":"Duplicado","cnpj":"11.222.333/0001-81"}"""), admin))
                .andExpect(status().isConflict());

        mvc.perform(auth(get("/api/admin/cotacao/1"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ofertas[0].fornecedorId").value(1))
                .andExpect(jsonPath("$.ofertas[0].melhorPreco").value(true))
                .andExpect(jsonPath("$.ofertas[1].fornecedorId").value(2));

        mvc.perform(auth(get("/api/admin/cotacao/1/historico"), admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(8));
    }

    @Test @Order(41)
    void compraRecebidaDaEntradaEAtualizaCusto() throws Exception {
        // bacon (7) do fornecedor 1, preco do catalogo vendido por KG
        mvc.perform(auth(post("/api/admin/fornecedores/1/produtos").contentType(MediaType.APPLICATION_JSON).content("""
                        {"ingredienteId":7,"preco":70.00,"unidadeVenda":"KG"}"""), admin))
                .andExpect(status().isCreated());

        JsonNode compra = json(mvc.perform(auth(post("/api/admin/compras").contentType(MediaType.APPLICATION_JSON).content("""
                        {"fornecedorId":1,"itens":[{"ingredienteId":7,"quantidade":5000}]}"""), gerente))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("RASCUNHO"))
                .andExpect(jsonPath("$.itens[0].precoUnitario").value(0.07))
                .andExpect(jsonPath("$.valorTotal").value(350.00)));
        long id = compra.get("id").asLong();

        mvc.perform(auth(post("/api/admin/compras/" + id + "/receber"), gerente))
                .andExpect(status().isUnprocessableEntity());          // ainda nao foi enviada
        mvc.perform(auth(patch("/api/admin/compras/" + id + "/enviar"), gerente))
                .andExpect(jsonPath("$.status").value("ENVIADO"));
        mvc.perform(auth(post("/api/admin/compras/" + id + "/receber").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lote\":\"L-99\",\"validade\":\"2027-01-31\"}"), gerente))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RECEBIDO"));

        assertThat(saldo(7)).isEqualByComparingTo("5800");
        mvc.perform(auth(get("/api/admin/ingredientes/7"), admin))
                .andExpect(jsonPath("$.custoUnitario").value(0.07));   // RN05
        // food cost do Maze Bacon subiu com o novo custo do bacon (recalculo automatico)
        mvc.perform(auth(get("/api/admin/pratos/2/custo"), admin))
                .andExpect(jsonPath("$.itens[3].custo").value(3.50));
    }

    // ------------------------------------------------------------------ dashboard e swagger

    @Test @Order(50)
    void dashboard() throws Exception {
        mvc.perform(auth(get("/api/admin/dashboard/resumo"), gerente)).andExpect(status().isOk())
                .andExpect(jsonPath("$.alertasEstoque").exists());
        mvc.perform(auth(get("/api/admin/dashboard/top-pratos"), gerente)).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(5))
                .andExpect(jsonPath("$[0].nome").value("Hamburguer Artesanal"));
        mvc.perform(auth(get("/api/admin/dashboard/vendas"), gerente)).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(14));
        mvc.perform(auth(get("/api/admin/dashboard/resumo"), cozinheiro)).andExpect(status().isForbidden());
    }

    @Test @Order(51)
    void swaggerDisponivel() throws Exception {
        mvc.perform(get("/v3/api-docs")).andExpect(status().isOk());
    }

    // ------------------------------------------------------------------ auxiliares

    private String token(String email) throws Exception {
        return json(mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"senha\":\"" + (email.startsWith("maria") ? "abc123" : "senha123") + "\"}"))
                .andExpect(status().isOk())).get("token").asText();
    }

    private MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder req, String token) {
        return req.header("Authorization", "Bearer " + token);
    }

    private JsonNode json(org.springframework.test.web.servlet.ResultActions r) throws Exception {
        return mapper.readTree(r.andReturn().getResponse().getContentAsString());
    }

    private java.math.BigDecimal saldo(long ingredienteId) throws Exception {
        return new java.math.BigDecimal(json(mvc.perform(auth(get("/api/admin/ingredientes/" + ingredienteId), admin)))
                .get("saldo").asText());
    }

    private void mudarStatus(String token, String novo, ResultMatcher esperado) throws Exception {
        mvc.perform(auth(patch("/api/admin/pedidos/" + pedidoId + "/status").contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"" + novo + "\"}"), token)).andExpect(esperado);
    }

    private void cancelar(String url, String token, ResultMatcher esperado) throws Exception {
        mvc.perform(auth(patch(url).contentType(MediaType.APPLICATION_JSON)
                .content("{\"motivo\":\"Cliente ligou desistindo\"}"), token)).andExpect(esperado);
    }
}
