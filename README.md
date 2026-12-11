# 🍔 Comanda Digital — Maze Burguer

Sistema de pedidos e gestão para **Dark Kitchen**. Ele tem cardápio online, carrinho e acompanhamento de pedidos para o cliente. Para a equipe, tem cozinha em tempo real, ficha técnica com cálculo de **food cost**, controle de estoque com baixa automática, fornecedores, cotação, compras e dashboard.

Projeto da disciplina do prof. Thiago Silva (UNASP), baseado no SRS **Comanda Digital v3.2**.

## 👥 Integrantes

- Marcos
- Ryan
- Issam
- Dhalessandro
- Lucca
- Bruno

## 🌐 Acesso em produção

| | URL |
|---|---|
| Front-end (Angular) | https://maze-burguer.vercel.app |
| API (Spring Boot) | https://comanda-digital-api-pe66.onrender.com/api |
| Swagger | https://comanda-digital-api-pe66.onrender.com/swagger-ui.html |
| Repositório | https://github.com/ryanalvessz1/maze-burguer |

> O plano gratuito do Render "dorme" após 15 min sem acesso. O primeiro acesso pode levar cerca de 50 s.

### Contas de teste (senha de todas: `senha123`)

| Perfil | E-mail | O que acessa |
|---|---|---|
| ADMIN | `admin@email.com` | Tudo, inclusive gestão de usuários |
| GERENTE | `gerente@email.com` | Dashboard, cardápio, fichas, estoque, fornecedores, compras, pedidos |
| COZINHEIRO | `cozinheiro@email.com` | Cozinha (kanban) e pedidos |
| CLIENTE | `cliente@email.com` | Cardápio, carrinho, checkout, meus pedidos, perfil |

## 🧱 Stack

| Camada | Tecnologias |
|---|---|
| Front-end | Angular 20 (NgModules, lazy loading), Reactive Forms, Signals, Chart.js (ng2-charts) |
| Back-end | Java 21, Spring Boot 3.5, Spring Data JPA/Hibernate, Spring Security + JWT (JJWT), Bean Validation, springdoc-openapi |
| Banco | PostgreSQL 17 com migrations **Flyway** (`V1__create_tables.sql`, `V2__seed_data.sql`) |
| Testes | JUnit 5 + MockMvc contra um **PostgreSQL embutido real** (zonky), 16 testes de integração |
| Deploy | Vercel (front), Render via Docker (API), Neon (PostgreSQL gerenciado) |

## 🗂️ Estrutura

```
maze-burguer/
├── backend/                     API Spring Boot
│   ├── src/main/java/br/unasp/comanda/
│   │   ├── controller/          REST (+ @PreAuthorize por perfil)
│   │   ├── service/             regras de negócio (RN01–RN10)
│   │   ├── repository/          Spring Data JPA + Specifications
│   │   ├── entity/              entidades JPA e enums
│   │   ├── dto/                 records de entrada/saída (nunca expõem entidades)
│   │   ├── security/            JWT (geração + filtro)
│   │   ├── exception/           @ControllerAdvice com erros padronizados
│   │   └── validation/          @CnpjValido (dígitos verificadores)
│   ├── src/main/resources/db/migration/   Flyway
│   └── Dockerfile
├── src/app/                     Front-end Angular
│   ├── core/                    models, services, interceptor JWT, guards
│   ├── landing/  auth/          página inicial, login e cadastro
│   ├── loja/                    área do cliente
│   └── admin/                   painel da equipe
├── docs/der.mmd                 DER (Mermaid)
├── vercel.json  render.yaml     configuração de deploy
```

**Arquitetura do back-end:** Controller → Service → Repository. Todas as listagens são paginadas (`Pageable`, `?page=0&size=20&sort=campo`). Os erros saem em um formato único:

```json
{ "timestamp": "...", "status": 422, "erro": "Unprocessable Entity",
  "mensagem": "Estoque insuficiente", "path": "/api/pedidos",
  "detalhes": ["Bacon fatiado: necessario 300 g, disponivel 120 g"] }
```

## 🗺️ DER

```mermaid
erDiagram
    USUARIO ||--o{ PEDIDO : "faz"
    USUARIO ||--o{ PEDIDO_COMPRA : cria
    CATEGORIA ||--o{ PRATO : agrupa
    PRATO ||--o| FICHA_TECNICA : possui
    FICHA_TECNICA ||--|{ FICHA_TECNICA_ITEM : contem
    INGREDIENTE ||--o{ FICHA_TECNICA_ITEM : "usado em"
    FORNECEDOR ||--o{ FORNECEDOR_PRODUTO : vende
    INGREDIENTE ||--o{ FORNECEDOR_PRODUTO : "ofertado em"
    FORNECEDOR ||--o{ PRECO_HISTORICO : registra
    INGREDIENTE ||--o{ PRECO_HISTORICO : tem
    FORNECEDOR ||--o{ PEDIDO_COMPRA : recebe
    PEDIDO_COMPRA ||--|{ PEDIDO_COMPRA_ITEM : contem
    INGREDIENTE ||--o{ PEDIDO_COMPRA_ITEM : "comprado em"
    PEDIDO ||--|{ PEDIDO_ITEM : contem
    PRATO ||--o{ PEDIDO_ITEM : "vendido em"
    PEDIDO ||--|{ PEDIDO_STATUS_HISTORICO : historico
    INGREDIENTE ||--o{ ESTOQUE_MOVIMENTACAO : movimenta
    PEDIDO |o--o{ ESTOQUE_MOVIMENTACAO : "baixa/estorno"
    PEDIDO_COMPRA |o--o{ ESTOQUE_MOVIMENTACAO : entrada
```

A versão completa, com todas as colunas, está em [`docs/der.mmd`](docs/der.mmd). A imagem está em [`docs/der.png`](docs/der.png).

## ⚙️ Regras de negócio implementadas

| Regra | Onde |
|---|---|
| **RN01:** prato só fica ATIVO com ficha técnica | `PratoService` |
| **RN02:** alerta quando o food cost passa de 35% | `FichaTecnicaService` (verde ≤ 30%, amarelo ≤ 35%, vermelho > 35%) |
| **RN03:** pedido só é aceito se houver estoque para todos os itens | `EstoqueService.verificarDisponibilidade` (422 com a lista do que falta) |
| **RN04:** cliente cancela até CONFIRMADO; depois, só gestor, com motivo | `PedidoService` |
| **Baixa e estorno:** a baixa acontece ao CONFIRMAR o pedido; o cancelamento estorna | `EstoqueService.baixarPedido` e `estornarPedido` |
| **RN05:** custo do ingrediente atualizado no recebimento da compra | `CompraService.receber` |
| **RN06:** exclusão lógica (DELETE apenas inativa/cancela) | coluna `status` em todas as entidades |
| **RN07:** CNPJ validado pelos dígitos verificadores e único | `@CnpjValido` |
| **RN08:** fator de correção ≥ 1,0 | `FichaTecnicaDTO` |
| **RN09:** cardápio público mostra só pratos ATIVOS | `PratoRepository.findCardapio` |
| **RN10:** e-mail de usuário único (409) | `AuthService` / `UsuarioService` |
| **Estoque:** saldo = Σ entradas + estornos − Σ saídas (nada é editado, só movimentado) | `estoque_movimentacao` |
| **Status:** o pedido avança só para o próximo status | `StatusPedido.proximo()` |
| **Unidades:** conversão G↔KG e ML↔L na ficha, na cotação e nas compras | `Unidade.converter` |

**Exemplo do SRS reproduzido no seed:** o Hambúrguer Artesanal (R$ 39,90) tem custo de **R$ 15,30** e food cost de **38,3%**, o que dispara o alerta 🔴.

## 💻 Como rodar localmente

Pré-requisitos: **JDK 21+** e **Node 20+**. Não é preciso instalar Maven nem PostgreSQL.

### 1. API: modo dev, com PostgreSQL embutido

```bash
cd backend
./mvnw spring-boot:test-run        # Windows: mvnw.cmd spring-boot:test-run
```

Sobe um PostgreSQL 17 temporário, aplica as migrations e o seed, e deixa a API em **http://localhost:8080**. O Swagger fica em http://localhost:8080/swagger-ui.html. Os dados são descartados quando a API para.

Para usar um PostgreSQL próprio, defina as variáveis abaixo e rode `./mvnw spring-boot:run`.

### 2. Front-end

```bash
npm install
npm start                          # http://localhost:4200
```

### 3. Testes

```bash
cd backend && ./mvnw test          # 16 testes de integração (auth, RBAC, food cost, estoque, pedidos, compras...)
npm run build                      # compila o front em modo produção
```

## 🔐 Variáveis de ambiente (API)

Nenhum segredo fica no código. Todos vêm do ambiente.

| Variável | Exemplo | Descrição |
|---|---|---|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://<host>/<db>?sslmode=require` | URL JDBC do PostgreSQL |
| `SPRING_DATASOURCE_USERNAME` | `neondb_owner` | usuário do banco |
| `SPRING_DATASOURCE_PASSWORD` | (segredo) | senha do banco |
| `JWT_SECRET` | (segredo, ≥ 32 caracteres) | chave HS256 dos tokens. Sem ela, a API gera uma chave aleatória a cada start |
| `CORS_ORIGINS` | `https://<projeto>.vercel.app` | origens permitidas, separadas por vírgula |
| `PORT` | `8080` | porta HTTP (o Render define sozinho) |

## 🚀 Deploy

1. **Banco (Neon):** crie o projeto e copie host, database, usuário e senha. Monte a URL como `jdbc:postgresql://<host>/<database>?sslmode=require`. O Flyway cria as tabelas no primeiro start.
2. **API (Render):** New → Blueprint → este repositório. O `render.yaml` usa o `backend/Dockerfile`. Preencha as variáveis no painel.
3. **Front (Vercel):** importe o repositório. O `vercel.json` já define o build, a pasta de saída e o rewrite das rotas do Angular. Antes, ajuste `apiUrl` em `src/environments/environment.prod.ts` para a URL da API.
4. Volte ao Render e coloque a URL da Vercel em `CORS_ORIGINS`.

## 📚 Principais endpoints

| Recurso | Endpoints | Perfil |
|---|---|---|
| Auth | `POST /api/auth/login`, `POST /api/auth/register`, `GET/PUT /api/auth/me` | público / logado |
| Cardápio | `GET /api/cardapio`, `/api/cardapio/categorias`, `/api/cardapio/{id}` | público |
| Pedidos do cliente | `POST /api/pedidos`, `GET /api/pedidos/meus`, `GET /api/pedidos/{id}/status`, `PATCH /api/pedidos/{id}/cancelar` | CLIENTE |
| Pedidos (equipe) | `GET /api/admin/pedidos`, `PATCH /api/admin/pedidos/{id}/status`, `PATCH .../cancelar` | ADMIN, GERENTE, COZINHEIRO |
| Pratos e ficha técnica | `/api/admin/pratos`, `/{id}/ficha`, `/{id}/custo`, `POST /simular-custo` | ADMIN, GERENTE |
| Estoque | `/api/admin/ingredientes`, `/api/admin/estoque/saldo`, `/alertas`, `/movimentacao(oes)` | ADMIN, GERENTE |
| Fornecedores e compras | `/api/admin/fornecedores`, `/{id}/produtos`, `/api/admin/cotacao/{ingredienteId}`, `/api/admin/compras` | ADMIN, GERENTE |
| Dashboard | `/api/admin/dashboard/resumo`, `/top-pratos`, `/vendas` | ADMIN, GERENTE |
| Usuários | `/api/admin/usuarios` | ADMIN |

A documentação completa e interativa está no Swagger.
