-- Fase 3.4 (A8): limite de 10 tentativas a cada 10 minutos por ação e endereço de rede.
begin;
select plan(8);

select is((select count(*) from generate_series(1, 10) n where registrar_tentativa('procurar_pedido', 'x')), 10::bigint,
  'as 10 primeiras passam');
select is(registrar_tentativa('procurar_pedido', 'x'), false, 'a 11ª em 10 minutos é recusada');
select is(registrar_tentativa('pagar', 'x'), true, 'outra ação tem o próprio limite');
select is(registrar_tentativa('procurar_pedido', 'y'), true, 'outro endereço tem o próprio limite');
update tentativas set quando = now() - interval '11 minutes' where acao = 'procurar_pedido' and chave = 'x';
select is(registrar_tentativa('procurar_pedido', 'x'), true, 'passada a janela, libera de novo');
-- Linhas velhas de qualquer endereço saem (não fica registro de endereço guardado para sempre).
insert into tentativas (acao, chave, quando) values ('pagar', 'z', now() - interval '11 minutes');
select registrar_tentativa('pagar', 'w');
select is((select count(*) from tentativas where chave = 'z'), 0::bigint, 'as tentativas velhas de outros endereços também saem');
select ok(not has_function_privilege('anon', 'public.registrar_tentativa(text, text)', 'execute')
  and not has_function_privilege('authenticated', 'public.registrar_tentativa(text, text)', 'execute'), 'só o servidor registra tentativas');
set local role anon;
select throws_ok('select count(*) from tentativas', '42501', null, 'o visitante não lê as tentativas');
reset role;

select * from finish();
rollback;
