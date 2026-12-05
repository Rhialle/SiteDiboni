-- Fase 3.3 (revisão final): as saídas do site não se estornam pelo estoque; o cliente vê o que
-- faltou; o e-mail fica reservado para não sair duas vezes; quando falta tudo, o e-mail diz isso.
begin;
select plan(8);

set constraints all immediate;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'dona@loja.test');
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000b', 'func@loja.test');
select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');
insert into categorias (nome) values ('Confeitaria');
select criar_produto('{"nome":"Forminha de papel","tipo_venda":"unidade","ncm":"48239099","variacao":{"nome":"Marrom","codigo_interno":"FM-1"}}');
select criar_produto('{"nome":"Granulado","tipo_venda":"unidade","ncm":"18069000","variacao":{"nome":"Pote","codigo_interno":"GR-1"}}');
create function pg_temp.var(p_codigo text) returns uuid language sql as $$ select id from variacoes where codigo_interno = p_codigo $$;
create function pg_temp.forma(p_codigo text) returns uuid language sql as $$ select id from formas_venda where variacao_id = pg_temp.var(p_codigo) $$;
insert into formas_venda (variacao_id, nome, fator, preco_centavos) values (pg_temp.var('FM-1'), 'Unidade', 1, 1500), (pg_temp.var('GR-1'), 'Unidade', 1, 990);
insert into produto_categorias select v.produto_id, (select id from categorias) from variacoes v;
insert into fotos (produto_id, caminho) select v.produto_id, 'f/1.jpg' from variacoes v;
select registrar_entrada_manual(pg_temp.var('FM-1'), 10, 0.50, 'compra');
select registrar_entrada_manual(pg_temp.var('GR-1'), 5, 0.30, 'compra');
select tests.sair();

create function pg_temp.saldo(p_codigo text) returns bigint language sql as $$
  select coalesce(sum(quantidade), 0)::bigint from saldos where variacao_id = pg_temp.var(p_codigo)
$$;
-- Pedido pago pelo caminho da 3.2 (criar e aprovar), como o servidor faz.
create function pg_temp.pedido_pago(p_fm integer, p_gr integer, p_email text default 'ana@exemplo.test') returns bigint language plpgsql as $$
declare
  v_itens jsonb := '[]';
  v_total integer := p_fm * 1500 + p_gr * 990;
  v_id bigint;
begin
  if p_fm > 0 then v_itens := v_itens || jsonb_build_object('forma_id', pg_temp.forma('FM-1'), 'quantidade', p_fm); end if;
  if p_gr > 0 then v_itens := v_itens || jsonb_build_object('forma_id', pg_temp.forma('GR-1'), 'quantidade', p_gr); end if;
  select pedido_id into v_id from criar_pedido(v_itens, jsonb_build_object('nome', 'Ana Teste', 'email', p_email, 'celular', '11987654321',
    'cpf', '52998224725', 'aceitou_politica', true), v_total);
  perform registrar_pagamento_site(v_id, 'MP-' || v_id, 'approved', v_total, 'pix');
  return v_id;
end;
$$;
create function pg_temp.item(p_pedido bigint, p_codigo text) returns bigint language sql as $$
  select id from pedido_itens where pedido_id = p_pedido and variacao_id = pg_temp.var(p_codigo)
$$;
-- Os códigos ficam numa tabela temporária, lidos antes de agir como funcionária ou administrador
-- (quem está logado não lê as tabelas dos pedidos).
create temp table p (nome text primary key, id bigint);
grant select on p to authenticated, anon;
create function pg_temp.p(p_nome text) returns bigint language sql as $$ select id from p where nome = p_nome $$;
create function pg_temp.guardar(p_nome text, p_pedido bigint) returns void language sql as $$
  insert into p values (p_nome, p_pedido), (p_nome || '.n', (select numero from pedidos where id = p_pedido)),
    (p_nome || '.fm', pg_temp.item(p_pedido, 'FM-1')), (p_nome || '.gr', pg_temp.item(p_pedido, 'GR-1'))
$$;

-- ---------------------------------------------------------------------------
select pg_temp.guardar('um', pg_temp.pedido_pago(1, 1));
select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');
select marcar_falta(pg_temp.p('um.gr'));
select tests.sair();
insert into p select 'mov.venda', min(id) from movimentacoes where tipo = 'venda_site';

select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');
select throws_ok(format('select estornar_movimentacao(%s, %L)', pg_temp.p('mov.venda'), 'teste'),
  'Movimentação de venda do site só sai pelo cancelamento do pedido.', 'a saída do site não se estorna pelo estoque');
select tests.sair();

select is((select bool_or((i ->> 'faltou')::boolean) from jsonb_array_elements(pedido_publico((select codigo from pedidos where id = pg_temp.p('um'))) -> 'itens') i),
  true, 'a página do cliente sabe o item que faltou');
select is((select (detalhe ->> 'todos_faltaram')::boolean from emails_pendentes(pg_temp.p('um')) where tipo = 'nao_deu'), false,
  'faltou um de dois: o e-mail não diz que faltou tudo');

select ok((select count(*) from reservar_emails(pg_temp.p('um'))) > 0, 'reservar devolve os e-mails pendentes');
select is((select count(*) from reservar_emails(pg_temp.p('um'))), 0::bigint, 'reservados, não saem de novo para outro envio ao mesmo tempo');
select marcar_email(id, false, 'fora do ar') from pedido_emails where pedido_id = pg_temp.p('um') and tipo = 'pago';
select is((select count(*) from reservar_emails(pg_temp.p('um'))), 1::bigint, 'o que falhou volta para a fila');

select pg_temp.guardar('dois', pg_temp.pedido_pago(0, 1));
select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');
select marcar_falta(pg_temp.p('dois.gr'));
select tests.sair();
select is((select (detalhe ->> 'todos_faltaram')::boolean from emails_pendentes(pg_temp.p('dois')) where tipo = 'nao_deu' and referencia <> ''), true,
  'faltou tudo: o e-mail diz isso');

select pg_temp.guardar('tres', pg_temp.pedido_pago(1, 0));
select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');
select cancelar_pedido(pg_temp.p('tres'), 'O cliente desistiu');
select tests.sair();
insert into p select 'mov.volta', max(id) from movimentacoes where tipo = 'devolucao_site';
select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');
select throws_ok(format('select estornar_movimentacao(%s, %L)', pg_temp.p('mov.volta'), 'teste'),
  'Movimentação de venda do site só sai pelo cancelamento do pedido.', 'a volta do cancelamento também não se estorna');
select tests.sair();

select * from finish();
rollback;
