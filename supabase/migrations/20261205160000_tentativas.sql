-- Loja online (fase 3.4, A8): limite de tentativas por ação e endereço de rede (guardado em hash).
-- 10 a cada 10 minutos; a janela libera sozinha. Só o servidor registra.

create table public.tentativas (
  id bigint generated always as identity primary key,
  acao text not null check (acao in ('procurar_pedido', 'pagar')),
  chave text not null check (char_length(chave) between 1 and 128),
  quando timestamptz not null default now()
);
create index tentativas_busca on public.tentativas (acao, chave, quando);
alter table public.tentativas enable row level security;
revoke all on public.tentativas from anon, authenticated;

create function public.registrar_tentativa(p_acao text, p_chave text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recentes integer;
begin
  -- Várias tentativas ao mesmo tempo do mesmo endereço contam uma de cada vez.
  perform pg_advisory_xact_lock(hashtext(p_acao || ':' || p_chave));
  delete from public.tentativas where acao = p_acao and chave = p_chave and quando < now() - interval '10 minutes';
  select count(*) into v_recentes from public.tentativas where acao = p_acao and chave = p_chave;
  if v_recentes >= 10 then
    return false;
  end if;
  insert into public.tentativas (acao, chave) values (p_acao, p_chave);
  return true;
end;
$$;

revoke execute on function public.registrar_tentativa(text, text) from public, anon, authenticated;
