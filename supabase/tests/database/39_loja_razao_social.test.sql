-- Fase 3.4: a razão social da loja, para a política de privacidade.
begin;
select plan(3);

update configuracoes set loja_razao_social = 'Di Boni Embalagens Ltda', cnpj_loja = '11222333000181' where id = 1;
select results_eq($$select razao_social, cnpj from vitrine_loja()$$, $$values ('Di Boni Embalagens Ltda'::text, '11222333000181'::text)$$,
  'a loja pública traz a razão social e o CNPJ');
select throws_ok($$update configuracoes set loja_razao_social = 'X' where id = 1$$, '23514', null, 'razão social com 1 caractere é recusada');
select ok(has_function_privilege('anon', 'public.vitrine_loja()', 'execute'), 'o visitante lê os dados da loja');

select * from finish();
rollback;
