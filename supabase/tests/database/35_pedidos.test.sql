-- Fase 3.2: pedidos do site. A sacola é cotada no banco; o pedido recalcula o preço e confere o
-- saldo do site; a aprovação tira só dos lotes que contam para o site, uma vez só, e devolve quando
-- falta produto, quando o pagamento é o segundo ou quando o valor não bate.
begin;
select plan(42);

set constraints all immediate;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'dona@loja.test');
select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');

insert into categorias (nome, ordem) values ('Confeitaria', 1);
select criar_produto('{"nome":"Forminha de papel","tipo_venda":"unidade","ncm":"48239099","variacao":{"nome":"Marrom","codigo_interno":"FM-1"}}');
select criar_produto('{"nome":"Granulado","tipo_venda":"peso","ncm":"18069000","controla_validade":true,"variacao":{"nome":"Chocolate","codigo_interno":"GR-1"}}');
select criar_produto('{"nome":"Copo","tipo_venda":"unidade","ncm":"39241000","variacao":{"nome":"300 ml","codigo_interno":"CP-1"}}');
select criar_produto('{"nome":"Pote","tipo_venda":"unidade","ncm":"39241000","variacao":{"codigo_interno":"PT-1"}}');
create function pg_temp.var(p_codigo text) returns uuid language sql as $$ select id from variacoes where codigo_interno = p_codigo $$;
create function pg_temp.prod(p_codigo text) returns uuid language sql as $$ select produto_id from variacoes where codigo_interno = p_codigo $$;
create function pg_temp.forma(p_codigo text, p_nome text) returns uuid language sql as $$
  select id from formas_venda where variacao_id = pg_temp.var(p_codigo) and nome = p_nome
$$;

insert into formas_venda (variacao_id, nome, fator, preco_centavos) values
  (pg_temp.var('FM-1'), 'Unidade', 1, 1500),
  (pg_temp.var('CP-1'), 'Unidade', 1, 300),
  (pg_temp.var('PT-1'), 'Unidade', 1, 200),
  (pg_temp.var('PT-1'), 'Caixa', 10, 1800);
insert into formas_venda (variacao_id, nome, fator, preco_centavos, peso_variavel) values (pg_temp.var('GR-1'), 'Granel', 1000, 4000, true);
insert into formas_venda (variacao_id, nome, fator, preco_centavos, porcao) values (pg_temp.var('GR-1'), 'Porção de 100 g', 100, 490, true);
insert into faixas_preco (forma_venda_id, quantidade_minima, preco_centavos) values (pg_temp.forma('FM-1', 'Unidade'), 5, 1350);
insert into produto_categorias
  select v.produto_id, (select id from categorias where nome = 'Confeitaria') from variacoes v;
insert into fotos (produto_id, caminho) select v.produto_id, 'f/1.jpg' from variacoes v;
update formas_venda set ativa = false where id = pg_temp.forma('PT-1', 'Caixa');

-- Estoque: Forminha 10; Granulado 200 g vencendo em 60 dias (conta) e 1000 g em 29 dias (não conta
-- com o mínimo de 30); Copo 1; Pote 50.
select registrar_entrada_manual(pg_temp.var('FM-1'), 10, 0.50, 'compra');
select registrar_entrada_manual(pg_temp.var('GR-1'), 200, 0.03, 'compra', hoje_sp() + 60, 'L-A');
select registrar_entrada_manual(pg_temp.var('GR-1'), 1000, 0.03, 'compra', hoje_sp() + 29, 'L-B');
select registrar_entrada_manual(pg_temp.var('CP-1'), 1, 0.10, 'compra');
select registrar_entrada_manual(pg_temp.var('PT-1'), 50, 0.10, 'compra');
select tests.sair();

create function pg_temp.saldo(p_codigo text) returns bigint language sql as $$
  select coalesce(sum(quantidade), 0)::bigint from saldos where variacao_id = pg_temp.var(p_codigo)
$$;
create function pg_temp.pedir(p_itens jsonb, p_total integer) returns bigint language sql as $$
  select pedido_id from criar_pedido(p_itens,
    '{"nome":"Ana Teste","email":"ana@exemplo.test","celular":"11987654321","cpf":"52998224725","aceitou_politica":true}', p_total)
$$;
create function pg_temp.item(p_codigo text, p_forma text, p_quantidade integer) returns jsonb language sql as $$
  select jsonb_build_object('forma_id', pg_temp.forma(p_codigo, p_forma), 'quantidade', p_quantidade)
$$;
create function pg_temp.cliente(p_cpf text) returns jsonb language sql as $$
  select jsonb_build_object('nome', 'Ana Teste', 'email', 'ana@exemplo.test', 'celular', '11987654321', 'cpf', p_cpf, 'aceitou_politica', true)
$$;
create function pg_temp.codigo(p_pedido bigint) returns uuid language sql as $$ select codigo from pedidos where id = p_pedido $$;

-- ---------------------------------------------------------------------------
-- O visitante
-- ---------------------------------------------------------------------------
create function pg_temp.visitante_nao_le(p_tabela text) returns boolean language plpgsql as $$
declare
  n bigint;
begin
  execute format('select count(*) from public.%I', p_tabela) into n;
  return n = 0;
exception when insufficient_privilege then
  return true;
end;
$$;
select pg_temp.pedir(jsonb_build_array(pg_temp.item('PT-1', 'Unidade', 1)), 200);
set local role anon;
select ok(pg_temp.visitante_nao_le('pedidos'), 'visitante não lê pedidos');
select ok(pg_temp.visitante_nao_le('pedido_itens'), 'visitante não lê os itens dos pedidos');
select ok(pg_temp.visitante_nao_le('pedido_pagamentos'), 'visitante não lê os pagamentos');
reset role;
select ok(not has_function_privilege('anon', 'public.criar_pedido(jsonb, jsonb, integer)', 'execute'), 'visitante não cria pedido direto');
select ok(not has_function_privilege('anon', 'public.registrar_pagamento_site(bigint, text, text, integer, text, text)', 'execute'),
  'visitante não registra pagamento');
select ok(not has_function_privilege('anon', 'public.marcar_pagamento_devolvido(text)', 'execute'), 'visitante não marca devolução');
select ok(has_function_privilege('anon', 'public.vitrine_sacola(jsonb)', 'execute'), 'visitante cota a sacola');
select ok(has_function_privilege('anon', 'public.pedido_publico(uuid)', 'execute'), 'visitante lê a página do pedido pelo código');

-- ---------------------------------------------------------------------------
-- A sacola
-- ---------------------------------------------------------------------------
select is(
  (select row(situacao, total_centavos, proxima_quantidade, proximo_preco_centavos)::text
   from vitrine_sacola(jsonb_build_array(pg_temp.item('FM-1', 'Unidade', 4)))),
  '(ok,6000,5,1350)', 'sacola: 4 de 10 em estoque, com a dica da faixa de 5'
);
select is(
  (select count(*) from vitrine_sacola(jsonb_build_array(pg_temp.item('FM-1', 'Unidade', 6), pg_temp.item('FM-1', 'Unidade', 6)))
   where situacao = 'sem_quantidade'),
  2::bigint, 'duas linhas da mesma variação que passam do saldo ficam as duas sem quantidade'
);
select is(
  (select situacao from vitrine_sacola(jsonb_build_array(pg_temp.item('GR-1', 'Porção de 100 g', 3)))),
  'sem_quantidade', 'o lote que vence antes do mínimo não conta para a sacola'
);
select is(
  (select situacao from vitrine_sacola(jsonb_build_array(pg_temp.item('PT-1', 'Caixa', 1)))),
  'fora', 'forma inativa fica fora do site'
);

-- ---------------------------------------------------------------------------
-- Criar o pedido
-- ---------------------------------------------------------------------------
select throws_ok(
  $$select criar_pedido(jsonb_build_array(pg_temp.item('FM-1', 'Unidade', 4)), pg_temp.cliente('52998224725'), 5000)$$,
  'Os preços mudaram: confira a sacola.', 'total diferente do recalculado'
);
select throws_ok(
  $$select criar_pedido(jsonb_build_array(pg_temp.item('FM-1', 'Unidade', 0)), pg_temp.cliente('52998224725'), 0)$$,
  'Informe uma quantidade de 1 a 999.', 'quantidade zero'
);
select throws_ok(
  $$select criar_pedido(jsonb_build_array(pg_temp.item('FM-1', 'Unidade', 1000)), pg_temp.cliente('52998224725'), 1350000)$$,
  'Informe uma quantidade de 1 a 999.', 'quantidade 1000'
);
select throws_ok(
  $$select criar_pedido(jsonb_build_array(pg_temp.item('FM-1', 'Unidade', 1)), pg_temp.cliente('11111111111'), 1500)$$,
  'Confira o CPF.', 'CPF com todos os dígitos iguais'
);
select throws_ok(
  $$select criar_pedido(jsonb_build_array(pg_temp.item('FM-1', 'Unidade', 1)), pg_temp.cliente('12345678900'), 1500)$$,
  'Confira o CPF.', 'CPF com dígito verificador errado'
);
select is((select min(numero) from pedidos), 1001::bigint, 'os pedidos começam no número 1001');
select ok((select bool_and(expira_em = criado_em + interval '30 minutes') from pedidos), 'o pedido vale 30 minutos');

-- ---------------------------------------------------------------------------
-- O pagamento
-- ---------------------------------------------------------------------------
create temp table p as select
  pg_temp.pedir(jsonb_build_array(pg_temp.item('FM-1', 'Unidade', 4)), 6000) as a,
  pg_temp.pedir(jsonb_build_array(pg_temp.item('FM-1', 'Unidade', 1)), 1500) as b,
  pg_temp.pedir(jsonb_build_array(pg_temp.item('CP-1', 'Unidade', 1)), 300) as c,
  pg_temp.pedir(jsonb_build_array(pg_temp.item('FM-1', 'Unidade', 1)), 1500) as d,
  pg_temp.pedir(jsonb_build_array(pg_temp.item('FM-1', 'Unidade', 1)), 1500) as e,
  pg_temp.pedir(jsonb_build_array(pg_temp.item('FM-1', 'Unidade', 1)), 1500) as f,
  pg_temp.pedir(jsonb_build_array(pg_temp.item('FM-1', 'Unidade', 1)), 1500) as g,
  pg_temp.pedir(jsonb_build_array(pg_temp.item('GR-1', 'Porção de 100 g', 2)), 980) as h;

select is(registrar_pagamento_site((select a from p), 'MP-1', 'approved', 6000, 'pix'), 'pago', 'aprovado: o pedido fica pago');
select is(pg_temp.saldo('FM-1'), 6::bigint, 'os 4 saíram do estoque');
select ok(
  exists (select 1 from movimentacoes m where m.tipo = 'venda_site' and m.usuario_id = '00000000-0000-0000-0000-000000000000'
          and m.origem = 'pedido' and m.origem_id = (select a from p)::text),
  'a saída é venda do site, feita pela loja online, com o pedido na origem'
);
select ok(
  exists (select 1 from movimentacoes_custos c join movimentacoes m on m.id = c.movimentacao_id
          where m.tipo = 'venda_site' and m.origem_id = (select a from p)::text),
  'a saída grava o custo do momento'
);
select is(registrar_pagamento_site((select a from p), 'MP-1', 'approved', 6000, 'pix'), 'nada', 'o mesmo aviso de novo não muda nada');
select is(pg_temp.saldo('FM-1'), 6::bigint, 'e não tira de novo');
select is(registrar_pagamento_site((select a from p), 'MP-2', 'approved', 6000, 'credit_card'), 'devolver',
  'um segundo pagamento aprovado no pedido pago é devolvido');

select is(registrar_pagamento_site((select b from p), 'MP-3', 'approved', 999, 'pix'), 'devolver', 'valor diferente é devolvido');
select is((select situacao from pedidos where id = (select b from p)), 'aguardando_pagamento', 'e o pedido continua aguardando');

-- O Copo acabou (perda da última unidade) antes da aprovação.
select movimentar_lote((select lote_id from saldos where variacao_id = pg_temp.var('CP-1')), 'perda_avaria', -1, 'quebrou',
  '00000000-0000-0000-0000-00000000000a');
select is(registrar_pagamento_site((select c from p), 'MP-4', 'approved', 300, 'pix'), 'devolver', 'aprovado sem saldo: devolve');
select is((select situacao || ' / ' || motivo_devolucao from pedidos where id = (select c from p)), 'devolvido / Não deu para separar',
  'o pedido fica devolvido porque não deu para separar');
select is(pg_temp.saldo('CP-1'), 0::bigint, 'o estoque não mexe e não fica negativo');

update pedidos set expira_em = now() - interval '1 minute' where id in ((select d from p), (select g from p));
select is(registrar_pagamento_site((select d from p), 'MP-5', 'approved', 1500, 'pix'), 'pago', 'Pix pago depois de vencer, com saldo, vale');

select is(registrar_pagamento_site((select e from p), 'MP-6', 'rejected', 1500, 'credit_card'), 'nada', 'recusado não muda o pedido');
select is(pedido_publico(pg_temp.codigo((select e from p))) ->> 'situacao', 'recusado', 'a página mostra recusado');
select registrar_pagamento_site((select f from p), 'MP-7', 'pending', 1500, 'pix', 'https://pix.exemplo/7');
select is(pedido_publico(pg_temp.codigo((select f from p))) ->> 'situacao', 'esperando_pix', 'Pix gerado e não pago: esperando o Pix');
select is(pedido_publico(pg_temp.codigo((select f from p))) ->> 'link_pix', 'https://pix.exemplo/7', 'com o link do Pix');
select is(pedido_publico(pg_temp.codigo((select g from p))) ->> 'situacao', 'nao_pago', 'venceu sem pagamento: não pago');
select ok(
  not (pedido_publico(pg_temp.codigo((select a from p))) ?| array['email', 'cpf', 'celular', 'cliente_email', 'cliente_cpf', 'cliente_celular']),
  'a página do pedido não devolve e-mail, CPF nem celular'
);

select is(registrar_pagamento_site((select h from p), 'MP-8', 'approved', 980, 'pix'), 'pago', 'porções pagas');
select is((select quantidade from saldos s join lotes l on l.id = s.lote_id where l.codigo = 'L-A'), 0::bigint,
  'as porções saíram do lote que conta para o site');
select is((select quantidade from saldos s join lotes l on l.id = s.lote_id where l.codigo = 'L-B'), 1000::bigint,
  'o lote que vence antes do mínimo ficou intacto');

select is((select nome from vitrine_produtos(p_ordem => 'mais_pedidos') limit 1), 'Forminha de papel',
  'os pedidos pagos contam nos mais pedidos');

select * from finish();
rollback;
