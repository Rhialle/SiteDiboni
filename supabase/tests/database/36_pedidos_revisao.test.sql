-- Fase 3.2 (revisão): a página do pedido sabe se a devolução já saiu, e o servidor acha as
-- devoluções que faltam para tentar de novo.
begin;
select plan(5);

set constraints all immediate;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'dona@loja.test');
select tests.entrar_como('00000000-0000-0000-0000-00000000000a', 'aal2');
insert into categorias (nome) values ('Confeitaria');
select criar_produto('{"nome":"Copo","tipo_venda":"unidade","ncm":"39241000","variacao":{"nome":"300 ml","codigo_interno":"CP-1"}}');
insert into formas_venda (variacao_id, nome, fator, preco_centavos) values ((select id from variacoes where codigo_interno = 'CP-1'), 'Unidade', 1, 300);
insert into produto_categorias select v.produto_id, (select id from categorias) from variacoes v;
insert into fotos (produto_id, caminho) select v.produto_id, 'f/1.jpg' from variacoes v;
select registrar_entrada_manual((select id from variacoes where codigo_interno = 'CP-1'), 1, 0.10, 'compra');
select tests.sair();

create temp table p as select pedido_id as id, codigo from criar_pedido(
  jsonb_build_array(jsonb_build_object('forma_id', (select id from formas_venda where nome = 'Unidade'), 'quantidade', 1)),
  '{"nome":"Ana Teste","email":"ana@exemplo.test","celular":"11987654321","cpf":"52998224725","aceitou_politica":true}', 300);

-- O Copo acabou antes da aprovação: o pagamento é devolvido.
select movimentar_lote((select lote_id from saldos limit 1), 'perda_avaria', -1, 'quebrou', '00000000-0000-0000-0000-00000000000a');
select registrar_pagamento_site((select id from p), 'MP-9', 'approved', 300, 'pix');

select is((pedido_publico((select codigo from p)) ->> 'devolucao_pendente')::boolean, true,
  'enquanto a devolução não sai, a página sabe que ela está pendente');
select is(array(select devolucoes_pendentes((select codigo from p))), array['MP-9'], 'o servidor acha a devolução que falta');
select ok(not has_function_privilege('anon', 'public.devolucoes_pendentes(uuid)', 'execute'), 'o visitante não lista devoluções');
select marcar_pagamento_devolvido('MP-9');
select is((pedido_publico((select codigo from p)) ->> 'devolucao_pendente')::boolean, false, 'depois de devolvido, não está mais pendente');
select is(array(select devolucoes_pendentes((select codigo from p))), '{}'::text[], 'e não falta mais nada');

select * from finish();
rollback;
