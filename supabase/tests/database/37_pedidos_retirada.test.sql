-- Fase 3.3: pedidos no painel. Separar, pronto, entregar (equipe); faltou e cancelar (administrador);
-- atrasado depois de 7 dias; fila de e-mails; devoluções parciais; procurar pedido pelo número e e-mail.
begin;
select plan(43);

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
-- Separar, pronto e entregar (a funcionária)
-- ---------------------------------------------------------------------------
select pg_temp.guardar('um', pg_temp.pedido_pago(2, 1));
select tests.entrar_como('00000000-0000-0000-0000-00000000000b', 'aal1');
select throws_ok(format('select marcar_pronto(%s)', pg_temp.p('um')), 'Marque todos os produtos antes de avisar o cliente.',
  'pronto só com todos os produtos marcados');
select throws_ok(format('select marcar_falta(%s)', pg_temp.p('um.gr')), 'Só o administrador pode fazer isso.',
  'a funcionária não marca falta');
select marcar_separado(pg_temp.p('um.fm'), true);
select marcar_separado(pg_temp.p('um.gr'), true);
select lives_ok(format('select marcar_pronto(%s)', pg_temp.p('um')), 'com tudo marcado, a funcionária avisa que está pronto');
select tests.sair();
select is((select situacao::text from pedidos where id = pg_temp.p('um')), 'pronto', 'o pedido fica pronto');
select is((select count(*) from pedido_emails where pedido_id = pg_temp.p('um') and tipo in ('pago', 'pronto')), 2::bigint,
  'a fila tem os e-mails de pago e de pronto, uma vez cada');
select tests.entrar_como('00000000-0000-0000-0000-00000000000b', 'aal1');
select entregar_pedido(pg_temp.p('um'));
select tests.sair();
select is((select situacao::text from pedidos where id = pg_temp.p('um')), 'retirado', 'entregue no balcão: retirado');
select tests.entrar_como('00000000-0000-0000-0000-00000000000b', 'aal1');
select throws_ok(format('select entregar_pedido(%s)', pg_temp.p('um')), 'O pedido mudou: atualize a página.', 'entregar de novo não vale');
select tests.sair();

-- ---------------------------------------------------------------------------
-- Faltou um produto (o administrador): devolve só o item, o estoque não mexe
-- ---------------------------------------------------------------------------
select pg_temp.guardar('dois', pg_temp.pedido_pago(1, 1));
create temp table antes as select pg_temp.saldo('GR-1') as gr;
select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');
select lives_ok(format('select marcar_falta(%s)', pg_temp.p('dois.gr')), 'o administrador marca a falta');
select tests.sair();
select is((select valor_centavos from pedido_devolucoes where pedido_id = pg_temp.p('dois')), 990, 'a devolução é só do item que faltou');
select is((select referencia from pedido_emails where pedido_id = pg_temp.p('dois') and tipo = 'nao_deu'),
  pg_temp.p('dois.gr')::text, 'o e-mail de não deu para separar fala do item');
select is(pg_temp.saldo('GR-1'), (select gr from antes), 'a falta não mexe no estoque');
select tests.entrar_como('00000000-0000-0000-0000-00000000000b', 'aal1');
select marcar_separado(pg_temp.p('dois.fm'), true);
select lives_ok(format('select marcar_pronto(%s)', pg_temp.p('dois')), 'o item em falta conta como resolvido para o pronto');
select tests.sair();

-- ---------------------------------------------------------------------------
-- Cancelar e devolver (o administrador)
-- ---------------------------------------------------------------------------
create temp table antes3 as select pg_temp.saldo('GR-1') as gr;
select pg_temp.guardar('tres', pg_temp.pedido_pago(1, 1));
select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');
select marcar_falta(pg_temp.p('tres.fm'));
select throws_ok(format('select cancelar_pedido(%s, %L)', pg_temp.p('tres'), ''), 'Informe o motivo do cancelamento.', 'cancelar pede o motivo');
select lives_ok(format('select cancelar_pedido(%s, %L)', pg_temp.p('tres'), 'O cliente desistiu'), 'o administrador cancela com motivo');
select tests.sair();
select is(pg_temp.saldo('GR-1'), (select gr from antes3), 'o que não faltou volta ao estoque');
select ok(exists (
  select 1 from movimentacoes d join movimentacoes s on s.lote_id = d.lote_id and s.tipo = 'venda_site' and s.origem_id = d.origem_id
  where d.tipo = 'devolucao_site' and d.origem = 'pedido' and d.origem_id = pg_temp.p('tres')::text), 'a volta é no mesmo lote da saída');
select is((select sum(valor_centavos) from pedido_devolucoes where pedido_id = pg_temp.p('tres')), 2490::bigint,
  'as devoluções somam o total do pedido');
select ok(exists (select 1 from pedido_emails where pedido_id = pg_temp.p('tres') and tipo = 'cancelado'), 'a fila tem o e-mail de cancelado');
select is((select situacao::text from pedidos where id = pg_temp.p('tres')), 'cancelado', 'o pedido fica cancelado');

select pg_temp.guardar('quatro', pg_temp.pedido_pago(0, 1));
select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');
select marcar_falta(pg_temp.p('quatro.gr'));
select tests.sair();
select is((select situacao::text from pedidos where id = pg_temp.p('quatro')), 'devolvido', 'faltou tudo: devolvido');

-- ---------------------------------------------------------------------------
-- Atrasado, avisos, procurar pedido
-- ---------------------------------------------------------------------------
select pg_temp.guardar('cinco', pg_temp.pedido_pago(1, 0));
select tests.entrar_como('00000000-0000-0000-0000-00000000000b', 'aal1');
select marcar_separado(pg_temp.p('cinco.fm'), true);
select marcar_pronto(pg_temp.p('cinco'));
select tests.sair();
update pedidos set pronto_em = now() - interval '8 days' where id = pg_temp.p('cinco');
select pg_temp.guardar('seis', pg_temp.pedido_pago(1, 0));
select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');
select ok(pg_temp.p('cinco') in (select id from pedidos_do_painel('atrasados')), 'pronto há 8 dias aparece em Atrasados');
select is((select atrasados from contagens_pedidos()), 1, 'a contagem de atrasados');
select is((select pedidos_atrasados from avisos_inicio()), 1, 'o administrador vê o aviso de atrasado');
select is((select pedidos_separar from avisos_inicio()), 1, 'o aviso de pedidos para separar');
select is((pedido_do_painel(pg_temp.p('dois.n')) -> 'itens') ->> 1 is not null, true,
  'o pedido no painel traz os itens');
select tests.sair();
select tests.entrar_como('00000000-0000-0000-0000-00000000000b', 'aal1');
select is((select pedidos_atrasados from avisos_inicio()), 0, 'a funcionária não recebe o aviso de atrasado');
select tests.sair();
select is(pedido_publico((select codigo from pedidos where id = pg_temp.p('cinco'))) ->> 'situacao', 'atrasado', 'a página do cliente diz atrasado');
select is(procurar_pedido((select numero from pedidos where id = pg_temp.p('cinco')), ' ANA@Exemplo.test '),
  (select codigo from pedidos where id = pg_temp.p('cinco')), 'procurar acha com o e-mail em maiúsculas e com espaços');
insert into p values ('sete', (select pedido_id from criar_pedido(
  jsonb_build_array(jsonb_build_object('forma_id', pg_temp.forma('FM-1'), 'quantidade', 1)),
  '{"nome":"Bia Teste","email":"bia@exemplo.test","celular":"11987654321","cpf":"52998224725","aceitou_politica":true}', 1500)));
select is(procurar_pedido((select numero from pedidos where id = pg_temp.p('sete')), 'ana@exemplo.test'), null::uuid,
  'o número de outro pedido com o e-mail certo não acha');

-- ---------------------------------------------------------------------------
-- E-mails e devoluções pendentes (servidor)
-- ---------------------------------------------------------------------------
select is((select count(*) from emails_pendentes(pg_temp.p('um')) where para = 'ana@exemplo.test'), 2::bigint, 'os e-mails pendentes do pedido');
select marcar_email(id, true, null) from emails_pendentes(pg_temp.p('um'));
select is((select count(*) from emails_pendentes(pg_temp.p('um'))), 0::bigint, 'enviado, sai da fila');
select is((select valor_centavos from devolucoes_a_fazer(pg_temp.p('dois'))), 990, 'a devolução parcial a fazer');
select is((select pagamento_id from devolucoes_a_fazer(pg_temp.p('dois'))), 'MP-' || pg_temp.p('dois'), 'com o pagamento aprovado do pedido');
select marcar_devolucao_feita(devolucao_id) from devolucoes_a_fazer(pg_temp.p('dois'));
select is((select count(*) from devolucoes_a_fazer(pg_temp.p('dois'))), 0::bigint, 'feita, não falta mais');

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
set local role anon;
select ok(pg_temp.visitante_nao_le('pedido_eventos'), 'visitante não lê o histórico');
select ok(pg_temp.visitante_nao_le('pedido_devolucoes'), 'visitante não lê as devoluções');
select ok(pg_temp.visitante_nao_le('pedido_emails'), 'visitante não lê os e-mails');
reset role;
select ok(not has_function_privilege('anon', 'public.pedidos_do_painel(text)', 'execute'), 'visitante não lista pedidos');
select ok(not has_function_privilege('anon', 'public.marcar_pronto(bigint)', 'execute'), 'visitante não marca pronto');
select ok(not has_function_privilege('authenticated', 'public.emails_pendentes(bigint)', 'execute'), 'só o servidor lê a fila de e-mails');
select ok(not has_function_privilege('authenticated', 'public.devolucoes_a_fazer(bigint)', 'execute'), 'só o servidor lê as devoluções a fazer');
select ok(has_function_privilege('anon', 'public.procurar_pedido(bigint, text)', 'execute'), 'visitante procura o pedido');

select is((select nome from vitrine_produtos(p_ordem => 'mais_pedidos') limit 1), 'Forminha de papel',
  'pedidos prontos e retirados contam nos mais pedidos');

select * from finish();
rollback;
