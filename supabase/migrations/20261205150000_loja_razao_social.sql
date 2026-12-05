-- Loja online (fase 3.4, A5): a razão social da loja, para a política de privacidade. A função
-- pública dos dados da loja passa a trazer a razão social e o CNPJ (dados públicos de empresa).

alter table public.configuracoes
  add column loja_razao_social text check (loja_razao_social is null or char_length(loja_razao_social) between 2 and 160);

drop function public.vitrine_loja();

create function public.vitrine_loja()
returns table (endereco text, horario text, contato text, razao_social text, cnpj text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.loja_endereco, c.loja_horario, c.loja_contato, c.loja_razao_social, c.cnpj_loja from public.configuracoes c where c.id = 1
$$;

revoke execute on function public.vitrine_loja() from public;
grant execute on function public.vitrine_loja() to anon, authenticated;
