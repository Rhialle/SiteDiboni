-- Fase 3.1 (revisão): as porções de granel não quebram a planilha nem o preço da lista do painel.
begin;
select plan(5);

set constraints all immediate;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'dona@loja.test');
select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');

select criar_produto('{"nome":"Granulado","tipo_venda":"peso","ncm":"18069000","variacao":{"nome":"Chocolate","codigo_interno":"GR-1"}}');
insert into formas_venda (variacao_id, nome, fator, preco_centavos, peso_variavel)
  values ((select id from variacoes where codigo_interno = 'GR-1'), 'Granel', 1000, 4000, true);
insert into formas_venda (variacao_id, nome, fator, preco_centavos, porcao)
  values ((select id from variacoes where codigo_interno = 'GR-1'), 'Porção de 100 g', 100, 490, true);

-- Lista do painel: "a partir de R$ X/kg" é o preço do kg, não o da porção.
select is((select menor_preco_centavos from buscar_produtos(p_termo => 'granulado')), 4000,
  'na lista do painel, o produto por peso mostra o preço do kg, não o da porção');

-- Exportação: a porção fica de fora (é cuidada só na ficha do produto).
select is(
  (select count(*) from jsonb_array_elements(catalogo_para_planilha() -> 'formas') f where f ->> 'codigo_interno' = 'GR-1'),
  1::bigint, 'a planilha exportada traz só o granel do produto por peso'
);

-- Importação da planilha que só tem o granel: o granel muda, a porção fica como está.
select lives_ok(
  $$select importar_planilha(jsonb_build_object('produtos', '[]'::jsonb, 'formas', jsonb_build_array(jsonb_build_object(
      'codigo_interno', 'GR-1',
      'formas', jsonb_build_array(jsonb_build_object('nome', 'Granel', 'fator', 1000, 'preco_centavos', 4200, 'faixas', '[]'::jsonb))))))$$,
  'a planilha com o granel do produto que tem porção é aceita'
);
select is((select preco_centavos from formas_venda where nome = 'Granel'), 4200, 'o preço do kg mudou pela planilha');
select ok(
  (select ativa and preco_centavos = 490 from formas_venda where nome = 'Porção de 100 g'),
  'a porção continua ativa e com o mesmo preço'
);

select * from finish();
rollback;
