-- =====================================================================
-- Comanda Digital - V2: dados iniciais (seed obrigatorio)
-- Todos os usuarios abaixo tem a senha: senha123 (hash BCrypt)
-- =====================================================================

-- ---------- Usuarios (1 por perfil) ----------
INSERT INTO usuario (id, nome, email, senha_hash, perfil, telefone, endereco) VALUES
 (1, 'Administrador',     'admin@email.com',      '$2a$10$NLrbrM0Dq/Lqlj92MkE9aOZXAaVXUDWFgRYTaQmKcnPwnGToCkN7i', 'ADMIN',      '11999990001', NULL),
 (2, 'Gerente Operacoes', 'gerente@email.com',    '$2a$10$NLrbrM0Dq/Lqlj92MkE9aOZXAaVXUDWFgRYTaQmKcnPwnGToCkN7i', 'GERENTE',    '11999990002', NULL),
 (3, 'Cozinheiro Chefe',  'cozinheiro@email.com', '$2a$10$NLrbrM0Dq/Lqlj92MkE9aOZXAaVXUDWFgRYTaQmKcnPwnGToCkN7i', 'COZINHEIRO', '11999990003', NULL),
 (4, 'Cliente Exemplo',   'cliente@email.com',    '$2a$10$NLrbrM0Dq/Lqlj92MkE9aOZXAaVXUDWFgRYTaQmKcnPwnGToCkN7i', 'CLIENTE',    '11988887777',
     'Rua das Flores, 123 - Centro, Sao Paulo/SP - CEP 05858-001');

-- ---------- Categorias ----------
INSERT INTO categoria (id, nome, descricao, ordem) VALUES
 (1, 'Lanches',    'Hamburgueres artesanais',         1),
 (2, 'Porcoes',    'Batatas e acompanhamentos',       2),
 (3, 'Bebidas',    'Refrigerantes e sucos',           3),
 (4, 'Sobremesas', 'Milkshakes e doces',              4);

-- ---------- Ingredientes (custo_unitario na unidade padrao) ----------
INSERT INTO ingrediente (id, nome, sku, unidade_padrao, estoque_minimo, custo_unitario) VALUES
 (1,  'Blend bovino 180g',    'CAR-001', 'G',  2000, 0.0450),
 (2,  'Pao brioche',          'PAD-001', 'UN',   30, 2.8000),
 (3,  'Queijo cheddar',       'LAT-001', 'G',  1000, 0.0650),
 (4,  'Alface',               'HOR-001', 'G',   500, 0.0120),
 (5,  'Tomate',               'HOR-002', 'G',  1000, 0.0080),
 (6,  'Molho especial',       'MOL-001', 'ML', 1000, 0.0320),
 (7,  'Bacon',                'CAR-002', 'G',  1000, 0.0600),
 (8,  'Peito de frango',      'CAR-003', 'G',  2000, 0.0280),
 (9,  'Batata palito',        'CON-001', 'G',  5000, 0.0150),
 (10, 'Oleo de soja',         'MER-001', 'ML', 3000, 0.0090),
 (11, 'Refrigerante lata',    'BEB-001', 'UN',   48, 3.2000),
 (12, 'Leite integral',       'LAT-002', 'ML', 2000, 0.0050),
 (13, 'Sorvete de baunilha',  'CON-002', 'G',  2000, 0.0300),
 (14, 'Cebola',               'HOR-003', 'G',  1000, 0.0060),
 (15, 'Hamburguer vegetal',   'CON-003', 'UN',   20, 6.5000),
 (16, 'Sal',                  'MER-002', 'G',   500, 0.0020);

-- ---------- Pratos ----------
INSERT INTO prato (id, categoria_id, nome, descricao, foto_url, preco_venda, tempo_preparo_min, status) VALUES
 (1, 1, 'Hamburguer Artesanal', 'Blend bovino de 180g, pao brioche, cheddar, alface, tomate e molho especial da casa.',
     'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500', 39.90, 20, 'ATIVO'),
 (2, 1, 'Maze Bacon', 'Blend bovino de 180g, bacon crocante, cheddar e molho especial no pao brioche.',
     'https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=500', 54.90, 22, 'ATIVO'),
 (3, 1, 'Maze Frango', 'Peito de frango grelhado, alface, tomate e molho especial no pao brioche.',
     'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=500', 32.90, 18, 'ATIVO'),
 (4, 1, 'Maze Veggie', 'Hamburguer vegetal, alface, tomate, cebola e molho especial no pao brioche.',
     'https://images.unsplash.com/photo-1520072959219-c595dc870360?w=500', 36.90, 15, 'ATIVO'),
 (5, 2, 'Batata Frita', 'Porcao de batata palito crocante com sal.',
     'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500', 19.90, 10, 'ATIVO'),
 (6, 2, 'Batata Cheddar e Bacon', 'Batata palito coberta com cheddar cremoso e bacon.',
     'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=500', 29.90, 12, 'ATIVO'),
 (7, 3, 'Refrigerante Lata', 'Lata 350ml gelada.',
     'https://images.unsplash.com/photo-1629203851122-3726ecdf080e?w=500', 9.90, 1, 'ATIVO'),
 (8, 4, 'Milkshake de Baunilha', 'Milkshake cremoso de sorvete de baunilha.',
     'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500', 18.90, 5, 'ATIVO');

-- ---------- Fichas tecnicas ----------
INSERT INTO ficha_tecnica (id, prato_id, rendimento, modo_preparo) VALUES
 (1, 1, 1, E'1. Selar o blend na chapa por 3 min de cada lado.\n2. Derreter o cheddar sobre a carne.\n3. Tostar o pao brioche.\n4. Montar: pao, molho, alface, tomate, carne e tampa.'),
 (2, 2, 1, E'1. Fritar o bacon ate ficar crocante.\n2. Selar o blend e derreter o cheddar.\n3. Montar com molho especial no pao tostado.'),
 (3, 3, 1, E'1. Temperar e grelhar o frango por 6 min.\n2. Tostar o pao.\n3. Montar com alface, tomate e molho.'),
 (4, 4, 1, E'1. Grelhar o hamburguer vegetal.\n2. Refogar a cebola.\n3. Montar com alface, tomate e molho.'),
 (5, 5, 2, E'1. Aquecer o oleo a 180 graus.\n2. Fritar a batata por 4 min.\n3. Escorrer e salgar. Rende 2 porcoes.'),
 (6, 6, 1, E'1. Fritar a batata.\n2. Cobrir com cheddar derretido e bacon picado.'),
 (7, 7, 1, E'1. Servir gelado.'),
 (8, 8, 1, E'1. Bater o sorvete com o leite no liquidificador por 1 min.\n2. Servir no copo gelado.');

INSERT INTO ficha_tecnica_item (ficha_tecnica_id, ingrediente_id, quantidade, unidade, fator_correcao) VALUES
 -- Hamburguer Artesanal (exemplo do SRS: custo R$ 15,30 / food cost 38,3%)
 (1, 1, 180, 'G', 1.00), (1, 2, 1, 'UN', 1.00), (1, 3, 40, 'G', 1.00),
 (1, 4, 30, 'G', 1.40),  (1, 5, 50, 'G', 1.25), (1, 6, 25, 'ML', 1.00),
 -- Maze Bacon
 (2, 1, 180, 'G', 1.00), (2, 2, 1, 'UN', 1.00), (2, 3, 40, 'G', 1.00),
 (2, 7, 50, 'G', 1.00),  (2, 6, 25, 'ML', 1.00),
 -- Maze Frango
 (3, 8, 150, 'G', 1.15), (3, 2, 1, 'UN', 1.00), (3, 4, 30, 'G', 1.40),
 (3, 5, 50, 'G', 1.25),  (3, 6, 25, 'ML', 1.00),
 -- Maze Veggie
 (4, 15, 1, 'UN', 1.00), (4, 2, 1, 'UN', 1.00), (4, 4, 30, 'G', 1.40),
 (4, 5, 50, 'G', 1.25),  (4, 14, 20, 'G', 1.10), (4, 6, 25, 'ML', 1.00),
 -- Batata Frita (rendimento 2 porcoes)
 (5, 9, 600, 'G', 1.00), (5, 10, 100, 'ML', 1.00), (5, 16, 6, 'G', 1.00),
 -- Batata Cheddar e Bacon
 (6, 9, 300, 'G', 1.00), (6, 10, 50, 'ML', 1.00), (6, 3, 60, 'G', 1.00), (6, 7, 40, 'G', 1.00),
 -- Refrigerante
 (7, 11, 1, 'UN', 1.00),
 -- Milkshake
 (8, 12, 200, 'ML', 1.00), (8, 13, 150, 'G', 1.00);

-- ---------- Fornecedores (CNPJs validos) ----------
INSERT INTO fornecedor (id, razao_social, cnpj, telefone, email, categorias) VALUES
 (1, 'Frigorifico Boi Bom Ltda',     '11222333000181', '1133334444', 'vendas@boibom.com.br',     'Carnes'),
 (2, 'Atacadao Central Alimentos SA','45321987000184', '1144445555', 'pedidos@atacadao.com.br',  'Mercearia, Laticinios, Bebidas, Congelados'),
 (3, 'Hortifruti Verde Vale ME',     '27654012000196', '1155556666', 'contato@verdevale.com.br', 'Hortifruti');

INSERT INTO fornecedor_produto (fornecedor_id, ingrediente_id, preco, unidade_venda) VALUES
 (1, 1, 0.0450, 'G'), (1, 7, 0.0600, 'G'), (1, 8, 0.0280, 'G'),
 (2, 1, 0.0480, 'G'), (2, 2, 2.8000, 'UN'), (2, 3, 0.0650, 'G'), (2, 6, 0.0320, 'ML'),
 (2, 7, 0.0620, 'G'), (2, 9, 0.0150, 'G'), (2, 10, 0.0090, 'ML'), (2, 11, 3.2000, 'UN'),
 (2, 12, 0.0050, 'ML'), (2, 13, 0.0300, 'G'), (2, 15, 6.5000, 'UN'), (2, 16, 0.0020, 'G'),
 (2, 5, 0.0095, 'G'),
 (3, 4, 0.0120, 'G'), (3, 5, 0.0080, 'G'), (3, 14, 0.0060, 'G');

-- Historico de precos (para o grafico de evolucao do RF-026)
INSERT INTO preco_historico (fornecedor_id, ingrediente_id, preco, created_at) VALUES
 (1, 1, 0.0410, CURRENT_TIMESTAMP - INTERVAL '120 days'),
 (1, 1, 0.0425, CURRENT_TIMESTAMP - INTERVAL '90 days'),
 (1, 1, 0.0440, CURRENT_TIMESTAMP - INTERVAL '60 days'),
 (1, 1, 0.0450, CURRENT_TIMESTAMP - INTERVAL '30 days'),
 (2, 1, 0.0430, CURRENT_TIMESTAMP - INTERVAL '120 days'),
 (2, 1, 0.0450, CURRENT_TIMESTAMP - INTERVAL '90 days'),
 (2, 1, 0.0470, CURRENT_TIMESTAMP - INTERVAL '60 days'),
 (2, 1, 0.0480, CURRENT_TIMESTAMP - INTERVAL '30 days'),
 (3, 5, 0.0070, CURRENT_TIMESTAMP - INTERVAL '90 days'),
 (3, 5, 0.0085, CURRENT_TIMESTAMP - INTERVAL '45 days'),
 (3, 5, 0.0080, CURRENT_TIMESTAMP - INTERVAL '15 days'),
 (2, 5, 0.0090, CURRENT_TIMESTAMP - INTERVAL '60 days'),
 (2, 5, 0.0095, CURRENT_TIMESTAMP - INTERVAL '20 days');

-- ---------- Estoque inicial (entrada por ajuste) ----------
-- Bacon e Refrigerante entram ABAIXO do minimo para demonstrar os alertas (RF-032).
INSERT INTO estoque_movimentacao (ingrediente_id, tipo, quantidade, motivo, lote, validade, custo_unitario, usuario_id, observacao) VALUES
 (1,  'ENTRADA', 20000, 'AJUSTE', 'L-INI-01', CURRENT_DATE + 10,  0.0450, 1, 'Estoque inicial'),
 (2,  'ENTRADA',   150, 'AJUSTE', 'L-INI-02', CURRENT_DATE + 5,   2.8000, 1, 'Estoque inicial'),
 (3,  'ENTRADA',  8000, 'AJUSTE', 'L-INI-03', CURRENT_DATE + 30,  0.0650, 1, 'Estoque inicial'),
 (4,  'ENTRADA',  4000, 'AJUSTE', 'L-INI-04', CURRENT_DATE + 4,   0.0120, 1, 'Estoque inicial'),
 (5,  'ENTRADA',  6000, 'AJUSTE', 'L-INI-05', CURRENT_DATE + 6,   0.0080, 1, 'Estoque inicial'),
 (6,  'ENTRADA',  5000, 'AJUSTE', 'L-INI-06', CURRENT_DATE + 60,  0.0320, 1, 'Estoque inicial'),
 (7,   'ENTRADA',  800, 'AJUSTE', 'L-INI-07', CURRENT_DATE + 15,  0.0600, 1, 'Estoque inicial'),
 (8,  'ENTRADA', 10000, 'AJUSTE', 'L-INI-08', CURRENT_DATE + 7,   0.0280, 1, 'Estoque inicial'),
 (9,  'ENTRADA', 30000, 'AJUSTE', 'L-INI-09', CURRENT_DATE + 90,  0.0150, 1, 'Estoque inicial'),
 (10, 'ENTRADA', 18000, 'AJUSTE', 'L-INI-10', CURRENT_DATE + 180, 0.0090, 1, 'Estoque inicial'),
 (11, 'ENTRADA',    30, 'AJUSTE', 'L-INI-11', CURRENT_DATE + 200, 3.2000, 1, 'Estoque inicial'),
 (12, 'ENTRADA', 10000, 'AJUSTE', 'L-INI-12', CURRENT_DATE + 8,   0.0050, 1, 'Estoque inicial'),
 (13, 'ENTRADA',  9000, 'AJUSTE', 'L-INI-13', CURRENT_DATE + 60,  0.0300, 1, 'Estoque inicial'),
 (14, 'ENTRADA',  3000, 'AJUSTE', 'L-INI-14', CURRENT_DATE + 15,  0.0060, 1, 'Estoque inicial'),
 (15, 'ENTRADA',    60, 'AJUSTE', 'L-INI-15', CURRENT_DATE + 90,  6.5000, 1, 'Estoque inicial'),
 (16, 'ENTRADA',  5000, 'AJUSTE', 'L-INI-16', CURRENT_DATE + 365, 0.0020, 1, 'Estoque inicial');

-- ---------- Pedidos historicos (para o dashboard nao comecar vazio) ----------
INSERT INTO pedido (id, cliente_id, status, canal, valor_total, forma_pagamento, pago, endereco_entrega, created_at, updated_at) VALUES
 (1,  4, 'FINALIZADO', 'SITE',     0, 'PIX',     TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '13 days', CURRENT_TIMESTAMP - INTERVAL '13 days'),
 (2,  4, 'FINALIZADO', 'SITE',     0, 'CREDITO', TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '12 days', CURRENT_TIMESTAMP - INTERVAL '12 days'),
 (3,  4, 'FINALIZADO', 'APP',      0, 'PIX',     TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '11 days', CURRENT_TIMESTAMP - INTERVAL '11 days'),
 (4,  4, 'FINALIZADO', 'SITE',     0, 'PIX',     TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_TIMESTAMP - INTERVAL '10 days'),
 (5,  4, 'FINALIZADO', 'TELEFONE', 0, 'DEBITO',  TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '9 days',  CURRENT_TIMESTAMP - INTERVAL '9 days'),
 (6,  4, 'FINALIZADO', 'SITE',     0, 'PIX',     TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '8 days',  CURRENT_TIMESTAMP - INTERVAL '8 days'),
 (7,  4, 'FINALIZADO', 'APP',      0, 'CREDITO', TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '7 days',  CURRENT_TIMESTAMP - INTERVAL '7 days'),
 (8,  4, 'FINALIZADO', 'SITE',     0, 'PIX',     TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '6 days',  CURRENT_TIMESTAMP - INTERVAL '6 days'),
 (9,  4, 'FINALIZADO', 'SITE',     0, 'PIX',     TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '5 days',  CURRENT_TIMESTAMP - INTERVAL '5 days'),
 (10, 4, 'FINALIZADO', 'APP',      0, 'PIX',     TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '4 days',  CURRENT_TIMESTAMP - INTERVAL '4 days'),
 (11, 4, 'FINALIZADO', 'SITE',     0, 'CREDITO', TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '3 days',  CURRENT_TIMESTAMP - INTERVAL '3 days'),
 (12, 4, 'FINALIZADO', 'SITE',     0, 'PIX',     TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '2 days',  CURRENT_TIMESTAMP - INTERVAL '2 days'),
 (13, 4, 'FINALIZADO', 'TELEFONE', 0, 'PIX',     TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '1 days',  CURRENT_TIMESTAMP - INTERVAL '1 days'),
 (14, 4, 'CANCELADO',  'SITE',     0, 'PIX',     TRUE, 'Rua das Flores, 123 - Centro', CURRENT_TIMESTAMP - INTERVAL '6 days',  CURRENT_TIMESTAMP - INTERVAL '6 days');

UPDATE pedido SET motivo_cancelamento = 'Cliente desistiu do pedido' WHERE id = 14;

INSERT INTO pedido_item (pedido_id, prato_id, quantidade, preco_unitario, observacoes) VALUES
 (1, 1, 2, 39.90, NULL), (1, 5, 1, 19.90, NULL), (1, 7, 2, 9.90, NULL),
 (2, 2, 1, 54.90, 'Bacon bem passado'), (2, 8, 1, 18.90, NULL),
 (3, 3, 2, 32.90, NULL), (3, 7, 2, 9.90, NULL),
 (4, 1, 1, 39.90, 'Sem cebola'), (4, 6, 1, 29.90, NULL),
 (5, 4, 1, 36.90, NULL), (5, 5, 1, 19.90, NULL), (5, 8, 1, 18.90, NULL),
 (6, 1, 3, 39.90, NULL), (6, 7, 3, 9.90, NULL),
 (7, 2, 2, 54.90, NULL), (7, 6, 1, 29.90, NULL),
 (8, 3, 1, 32.90, NULL), (8, 5, 2, 19.90, NULL),
 (9, 1, 2, 39.90, NULL), (9, 8, 2, 18.90, NULL),
 (10, 4, 2, 36.90, NULL), (10, 7, 2, 9.90, NULL),
 (11, 1, 1, 39.90, NULL), (11, 2, 1, 54.90, NULL), (11, 6, 2, 29.90, NULL),
 (12, 3, 2, 32.90, NULL), (12, 5, 1, 19.90, NULL), (12, 8, 1, 18.90, NULL),
 (13, 1, 4, 39.90, NULL), (13, 7, 3, 9.90, NULL),
 (14, 2, 1, 54.90, NULL);

UPDATE pedido p SET valor_total = (SELECT SUM(i.quantidade * i.preco_unitario) FROM pedido_item i WHERE i.pedido_id = p.id);

INSERT INTO pedido_status_historico (pedido_id, status, usuario_id, created_at)
SELECT id, 'RECEBIDO', cliente_id, created_at FROM pedido;
INSERT INTO pedido_status_historico (pedido_id, status, usuario_id, created_at)
SELECT id, status, 2, updated_at + INTERVAL '40 minutes' FROM pedido;

-- ---------- Ajusta as sequences (inserimos IDs fixos acima) ----------
SELECT setval(pg_get_serial_sequence('usuario', 'id'),       (SELECT MAX(id) FROM usuario));
SELECT setval(pg_get_serial_sequence('categoria', 'id'),     (SELECT MAX(id) FROM categoria));
SELECT setval(pg_get_serial_sequence('ingrediente', 'id'),   (SELECT MAX(id) FROM ingrediente));
SELECT setval(pg_get_serial_sequence('prato', 'id'),         (SELECT MAX(id) FROM prato));
SELECT setval(pg_get_serial_sequence('ficha_tecnica', 'id'), (SELECT MAX(id) FROM ficha_tecnica));
SELECT setval(pg_get_serial_sequence('fornecedor', 'id'),    (SELECT MAX(id) FROM fornecedor));
SELECT setval(pg_get_serial_sequence('pedido', 'id'),        (SELECT MAX(id) FROM pedido));
