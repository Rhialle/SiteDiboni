-- Loja online (fase 3.4), revisão final: cada registro apaga as tentativas velhas de qualquer endereço,
-- para não ficar endereço guardado para sempre.

create index tentativas_quando on public.tentativas (quando);

create or replace function public.registrar_tentativa(p_acao text, p_chave text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recentes integer;
begin
  perform pg_advisory_xact_lock(hashtext(p_acao || ':' || p_chave));
  delete from public.tentativas where quando < now() - interval '10 minutes';
  select count(*) into v_recentes from public.tentativas where acao = p_acao and chave = p_chave;
  if v_recentes >= 10 then
    return false;
  end if;
  insert into public.tentativas (acao, chave) values (p_acao, p_chave);
  return true;
end;
$$;
