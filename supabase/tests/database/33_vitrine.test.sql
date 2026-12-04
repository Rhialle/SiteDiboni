-- Fase 3.1: o catálogo público do site (funções vitrine_*). O visitante não lê tabela nenhuma;
-- as funções devolvem só o que é público, com "tem na loja" ou "esgotado" pelo fator da forma.
begin;
select plan(34);

set constraints all immediate;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'dona@loja.test');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000b', 'func@loja.test');
select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');

-- Seções: Confeitaria › Forminhas, Descartáveis e Vazia (sem produto).
insert into categorias (nome, ordem) values ('Confeitaria', 1), ('Descartáveis', 2), ('Vazia', 3);
insert into categorias (nome, categoria_pai_id) values ('Forminhas', (select id from categorias where nome = 'Confeitaria'));
create function pg_temp.cat(p_nome text) returns uuid language sql as $$ select id from categorias where nome = p_nome $$;

select criar_produto('{"nome":"Forminha de papel","tipo_venda":"unidade","ncm":"48239099","apto_forno":true,"apto_alimento":true,"variacao":{"nome":"Marrom","codigo_interno":"FM-1"}}');
select criar_produto('{"nome":"Granulado","tipo_venda":"peso","ncm":"18069000","controla_validade":true,"apto_alimento":true,"variacao":{"nome":"Chocolate","codigo_interno":"GR-1"}}');
select criar_produto('{"nome":"Copo","tipo_venda":"unidade","ncm":"39241000","variacao":{"nome":"300 ml","codigo_interno":"CP-1"}}');
select criar_produto('{"nome":"Pote","tipo_venda":"unidade","ncm":"39241000","variacao":{"codigo_interno":"PT-1"}}');
select criar_produto('{"nome":"Caixa","tipo_venda":"unidade","ncm":"48191000","variacao":{"codigo_interno":"CX-1"}}');
create function pg_temp.var(p_codigo text) returns uuid language sql as $$ select id from variacoes where codigo_interno = p_codigo $$;
create function pg_temp.prod(p_codigo text) returns uuid language sql as $$ select produto_id from variacoes where codigo_interno = p_codigo $$;
create function pg_temp.forma(p_codigo text, p_nome text) returns uuid language sql as $$
  select id from formas_venda where variacao_id = pg_temp.var(p_codigo) and nome = p_nome
$$;

insert into formas_venda (variacao_id, nome, fator, preco_centavos) values
  (pg_temp.var('FM-1'), 'Unidade', 1, 20),
  (pg_temp.var('FM-1'), 'Pacote com 100', 100, 1500),
  (pg_temp.var('CP-1'), 'Pacote com 50', 50, 890),
  (pg_temp.var('PT-1'), 'Unidade', 1, 300),
  (pg_temp.var('CX-1'), 'Unidade', 1, 100);
insert into formas_venda (variacao_id, nome, fator, preco_centavos, peso_variavel) values (pg_temp.var('GR-1'), 'Granel', 1000, 4000, true);
insert into formas_venda (variacao_id, nome, fator, preco_centavos, porcao) values
  (pg_temp.var('GR-1'), 'Porção de 100 g', 100, 490, true),
  (pg_temp.var('GR-1'), 'Porção de 250 g', 250, 1150, true);
insert into faixas_preco (forma_venda_id, quantidade_minima, preco_centavos) values (pg_temp.forma('FM-1', 'Pacote com 100'), 5, 1350);
update formas_venda set codigo_barras = '7891000000021' where id = pg_temp.forma('FM-1', 'Pacote com 100');

insert into produto_categorias values
  (pg_temp.prod('FM-1'), pg_temp.cat('Forminhas')), (pg_temp.prod('GR-1'), pg_temp.cat('Confeitaria')),
  (pg_temp.prod('CP-1'), pg_temp.cat('Descartáveis')), (pg_temp.prod('PT-1'), pg_temp.cat('Descartáveis')),
  (pg_temp.prod('CX-1'), pg_temp.cat('Descartáveis'));
insert into fotos (produto_id, caminho) values
  (pg_temp.prod('FM-1'), 'fm/1.jpg'), (pg_temp.prod('GR-1'), 'gr/1.jpg'), (pg_temp.prod('CP-1'), 'cp/1.jpg'), (pg_temp.prod('CX-1'), 'cx/1.jpg');
update produtos set inativo = true where id = pg_temp.prod('CX-1');
insert into compatibilidades (variacao_a_id, variacao_b_id) values (pg_temp.var('FM-1'), pg_temp.var('GR-1'));

-- Estoque: Forminha 150 un; Granulado 200 g vencendo em 60 dias e 1000 g vencendo em 29 dias; Copo nada.
select registrar_entrada_manual(pg_temp.var('FM-1'), 150, 0.05, 'compra');
select registrar_entrada_manual(pg_temp.var('GR-1'), 200, 0.03, 'compra', hoje_sp() + 60, 'L-A');
select registrar_entrada_manual(pg_temp.var('GR-1'), 1000, 0.03, 'compra', hoje_sp() + 29, 'L-B');
select tests.sair();

create function pg_temp.disp(p_codigo text, p_forma text) returns boolean language sql as $$
  select (f ->> 'disponivel')::boolean
  from jsonb_array_elements(vitrine_produto(left(pg_temp.prod(p_codigo)::text, 8)) -> 'variacoes') v,
       jsonb_array_elements(v -> 'formas') f
  where f ->> 'nome' = p_forma
$$;

-- O visitante (anon) não lê as tabelas (o banco recusa ou não devolve nada); lê as funções.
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
set local role anon;
select ok(pg_temp.visitante_nao_le('produtos'), 'visitante não lê produtos');
select ok(pg_temp.visitante_nao_le('saldos'), 'visitante não lê saldos');
select ok(pg_temp.visitante_nao_le('lotes'), 'visitante não lê lotes');
select ok(pg_temp.visitante_nao_le('movimentacoes_custos'), 'visitante não lê custos');
select ok(pg_temp.visitante_nao_le('configuracoes'), 'visitante não lê configurações');
select isnt_empty('select * from vitrine_secoes()', 'visitante lê as seções do site');
reset role;

select is(
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname like 'vitrine\_%' and pg_get_function_result(p.oid) ~* '(custo|saldo|lote|ncm|cest)'),
  0::bigint, 'nenhuma função da vitrine devolve custo, saldo, lote, NCM ou CEST'
);
select ok(vitrine_produto(left(pg_temp.prod('FM-1')::text, 8))::text !~* '(custo|saldo|lote|ncm|cest)', 'a página do produto não leva dados internos');

select set_eq('select nome from vitrine_secoes()', array['Confeitaria', 'Forminhas', 'Descartáveis'], 'seção sem produto ativo não aparece');
select set_eq('select nome from vitrine_produtos()', array['Forminha de papel', 'Granulado', 'Copo'], 'incompleto e inativo não aparecem');
select is((select disponivel from vitrine_produtos() where nome = 'Copo'), false, 'produto sem estoque aparece como esgotado');

select is(pg_temp.disp('GR-1', 'Porção de 100 g'), true, 'porção de 100 g disponível');
select is(pg_temp.disp('GR-1', 'Porção de 250 g'), false, 'porção de 250 g esgotada: só os 200 g com validade boa contam');
select is(pg_temp.disp('GR-1', 'Granel'), null, 'granel pesado na hora não aparece no site');
update configuracoes set dias_validade_minima_site = 20;
select is(pg_temp.disp('GR-1', 'Porção de 250 g'), true, 'com mínimo de 20 dias, o lote de 29 dias conta');
update configuracoes set dias_validade_minima_site = 30;
select is(pg_temp.disp('FM-1', 'Pacote com 100'), true, 'Pacote com 100 disponível com 150 unidades');

-- Vendas: Granulado em duas vendas, Forminha em uma (51 un), Copo em três vendas antigas.
create function pg_temp.item(p_forma uuid, p_qtd integer) returns jsonb language sql as $$
  select jsonb_build_object('forma_venda_id', p_forma, 'quantidade', p_qtd)
$$;
create function pg_temp.pix(p_valor integer) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('forma', 'pix', 'valor_centavos', p_valor))
$$;
select tests.entrar_como('00000000-0000-0000-0000-00000000000b', 'aal1');
select abrir_caixa(0);
create temp table velhas (id bigint);
insert into velhas select venda_id from registrar_venda(jsonb_build_array(pg_temp.item(pg_temp.forma('CP-1', 'Pacote com 50'), 1)), 0, pg_temp.pix(890), 890);
insert into velhas select venda_id from registrar_venda(jsonb_build_array(pg_temp.item(pg_temp.forma('CP-1', 'Pacote com 50'), 1)), 0, pg_temp.pix(890), 890);
insert into velhas select venda_id from registrar_venda(jsonb_build_array(pg_temp.item(pg_temp.forma('CP-1', 'Pacote com 50'), 1)), 0, pg_temp.pix(890), 890);
select registrar_venda(jsonb_build_array(pg_temp.item(pg_temp.forma('GR-1', 'Porção de 100 g'), 1)), 0, pg_temp.pix(490), 490);
select registrar_venda(jsonb_build_array(pg_temp.item(pg_temp.forma('GR-1', 'Porção de 100 g'), 1)), 0, pg_temp.pix(490), 490);
select registrar_venda(jsonb_build_array(pg_temp.item(pg_temp.forma('FM-1', 'Unidade'), 51)), 0, pg_temp.pix(1020), 1020);
select tests.sair();
update vendas set vendida_em = now() - interval '100 days' where id in (select id from velhas);
-- A venda sem saldo do Copo deu entrada e saída: o saldo continua zero.

select is(pg_temp.disp('FM-1', 'Pacote com 100'), false, 'com 99 unidades o Pacote com 100 fica esgotado');
select is(pg_temp.disp('FM-1', 'Unidade'), true, 'e a Unidade continua disponível');

select results_eq(
  $$select nome from vitrine_produtos(p_ordem => 'mais_pedidos')$$,
  $$values ('Granulado'), ('Forminha de papel'), ('Copo')$$,
  'mais pedidos: vendas dos últimos 90 dias (as do Copo são antigas)'
);
select is((select nome from vitrine_produtos(p_ordem => 'menor_preco') limit 1), 'Forminha de papel', 'menor preço: a Unidade de R$ 0,20 primeiro');
select is((select preco_centavos from vitrine_produtos() where nome = 'Forminha de papel'), 20, 'preço da lista é o da forma mais barata disponível');
select set_eq('select nome from vitrine_produtos(p_so_disponiveis => true)', array['Forminha de papel', 'Granulado'], 'só o que tem na loja tira o esgotado');
select set_eq($$select nome from vitrine_produtos(p_aptidoes => '{forno}')$$, array['Forminha de papel'], 'filtro vai ao forno');
select set_eq($$select nome from vitrine_produtos(p_secao => pg_temp.cat('Confeitaria'))$$, array['Forminha de papel', 'Granulado'], 'a seção inclui as subcategorias');
select is((select total from vitrine_produtos(p_limite => 1) limit 1), 3::bigint, 'o total conta tudo, mesmo com limite');

select is((select nome from vitrine_produtos(p_termo => 'granuado') limit 1), 'Granulado', 'busca aceita erro de digitação');
select is((select nome from vitrine_produtos(p_termo => 'FORMÍNHA') limit 1), 'Forminha de papel', 'busca sem acento e sem caixa');
select is((select nome from vitrine_produtos(p_termo => '7891000000021') limit 1), 'Forminha de papel', 'busca pelo código de barras do pacote');
select lives_ok(
  $$select (select count(*) from vitrine_produtos(p_termo => '%')) + (select count(*) from vitrine_produtos(p_termo => '_'))
    + (select count(*) from vitrine_produtos(p_termo => '''')) + (select count(*) from vitrine_produtos(p_termo => '🎈'))
    + (select count(*) from vitrine_produtos(p_termo => repeat('a', 500)))$$,
  'busca com caracteres especiais não dá erro'
);

select ok(
  vitrine_produto(left(pg_temp.prod('FM-1')::text, 8)) @> jsonb_build_object(
    'aptidoes', jsonb_build_array('forno', 'alimento'),
    'trilha', jsonb_build_array(jsonb_build_object('nome', 'Confeitaria'), jsonb_build_object('nome', 'Forminhas'))
  ) and vitrine_produto(left(pg_temp.prod('FM-1')::text, 8)) -> 'combina' -> 0 ->> 'nome' = 'Granulado',
  'a página do produto traz aptidões, trilha e combina com'
);
select ok(
  vitrine_produto('00000000') is null and vitrine_produto(left(pg_temp.prod('CX-1')::text, 8)) is null,
  'prefixo inexistente ou produto inativo: nada'
);
select is((select termo from vitrine_parecidos('granuado') limit 1), 'Granulado', 'parecidos sugere Granulado');
select set_eq($$select unnest(vitrine_aptidoes(pg_temp.cat('Confeitaria')))$$, array['forno', 'alimento'],
  'as aptidões da seção (com as subcategorias), numa consulta só');
select ok(has_function_privilege('anon', 'public.vitrine_aptidoes(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.vitrine_formas_de(uuid[])', 'execute'),
  'o visitante chama as aptidões, mas não a função interna das formas');

select * from finish();
rollback;
