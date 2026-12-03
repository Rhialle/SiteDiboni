-- Fase 3.1: o cadastro para o site (validade mínima, dados da loja, descrição da seção e porções de granel).
begin;
select plan(9);

set constraints all immediate;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'dona@loja.test');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000b', 'func@loja.test');

select is((select dias_validade_minima_site from configuracoes), 30, 'validade mínima do site começa em 30 dias');
select throws_ok(
  $$update configuracoes set dias_validade_minima_site = 400$$,
  '23514', null, 'validade mínima acima de 365 dias é recusada'
);

select tests.entrar_como('00000000-0000-0000-0000-00000000000b', 'aal1');
update configuracoes set dias_validade_minima_site = 10, loja_endereco = 'Rua da funcionária';
select tests.sair();
select is(
  (select coalesce(loja_endereco, '') || dias_validade_minima_site from configuracoes),
  '30', 'funcionária não altera os dados da loja nem a validade mínima'
);

select throws_ok(
  format($$insert into categorias (nome, descricao) values ('Longa', %L)$$, repeat('a', 301)),
  '23514', null, 'descrição da seção com mais de 300 caracteres é recusada'
);

select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');
select criar_produto('{"nome":"Granulado","tipo_venda":"peso","variacao":{"nome":"Chocolate","codigo_interno":"GR-1"}}');
insert into formas_venda (variacao_id, nome, fator, preco_centavos, peso_variavel)
  values ((select id from variacoes where codigo_interno = 'GR-1'), 'Granel', 1000, 4000, true);
select lives_ok(
  $$insert into formas_venda (variacao_id, nome, fator, preco_centavos, porcao)
    values ((select id from variacoes where codigo_interno = 'GR-1'), 'Porção de 100 g', 100, 490, true)$$,
  'produto por peso aceita uma porção fixa (fator em gramas)'
);
select throws_ok(
  $$insert into formas_venda (variacao_id, nome, fator, preco_centavos)
    values ((select id from variacoes where codigo_interno = 'GR-1'), 'Pacote com 100', 100, 600)$$,
  'Produto vendido por peso só tem forma a granel.',
  'forma comum (sem ser porção) em produto por peso continua recusada'
);
select criar_produto('{"nome":"Forminha","tipo_venda":"unidade","variacao":{"nome":"N4","codigo_interno":"FM-1"}}');
select throws_ok(
  $$insert into formas_venda (variacao_id, nome, fator, preco_centavos, porcao)
    values ((select id from variacoes where codigo_interno = 'FM-1'), 'Porção de 100 g', 100, 490, true)$$,
  'Só produto vendido por peso tem porção.',
  'produto por unidade não aceita porção'
);
select results_eq(
  $$select preco_unitario_centavos, total_centavos from preco_da_linha(
      (select id from formas_venda where nome = 'Porção de 100 g'), 2)$$,
  $$values (490, 980)$$,
  'duas porções de 100 g custam 2 × R$ 4,90'
);
select throws_ok(
  $$update produtos set tipo_venda = 'unidade' where nome = 'Granulado'$$,
  'Não dá para mudar o tipo de venda: há formas de venda que não combinam com ele.',
  'mudar o tipo de venda continua recusado com granel cadastrado'
);

select * from finish();
rollback;
