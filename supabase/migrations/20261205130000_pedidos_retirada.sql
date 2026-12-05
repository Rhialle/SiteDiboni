-- Loja online (fase 3.3): pedidos no painel (P1 a P21). Separar, pronto e entregar (equipe); faltou
-- e cancelar e devolver (administrador); histórico; devoluções parciais; fila de e-mails; procurar
-- pedido. O banco decide e põe na fila; o servidor manda os e-mails e as devoluções.

-- A regra da 3.2 "pago_em só na situação pago" passa a valer para todas as situações depois do pagamento.
do $$
declare
  v_nome text;
begin
  select conname into v_nome from pg_constraint
  where conrelid = 'public.pedidos'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%pago_em IS NOT NULL%';
  execute format('alter table public.pedidos drop constraint %I', v_nome);
end;
$$;
alter table public.pedidos add constraint pedidos_pago_em check (
  (situacao not in ('pago', 'pronto', 'retirado', 'cancelado') or pago_em is not null)
  and (situacao <> 'aguardando_pagamento' or pago_em is null));

alter table public.pedidos
  add column pronto_em timestamptz,
  add column pronto_por uuid,
  add column retirado_em timestamptz,
  add column retirado_por uuid,
  add column cancelado_em timestamptz,
  add column cancelado_por uuid,
  add column motivo_cancelamento text check (motivo_cancelamento is null or char_length(motivo_cancelamento) between 3 and 300);

alter table public.pedido_itens
  add column separado_em timestamptz,
  add column separado_por uuid,
  add column faltou_em timestamptz,
  add column faltou_por uuid,
  add column falta_conferida_em timestamptz,
  add column falta_conferida_por uuid;

create index pedidos_situacao on public.pedidos (situacao, pago_em);

create table public.pedido_eventos (
  id bigint generated always as identity primary key,
  pedido_id bigint not null references public.pedidos (id),
  quando timestamptz not null default now(),
  usuario_id uuid,
  texto text not null
);
create index pedido_eventos_pedido on public.pedido_eventos (pedido_id, quando);

create table public.pedido_devolucoes (
  id bigint generated always as identity primary key,
  pedido_id bigint not null references public.pedidos (id),
  pagamento_id text not null references public.pedido_pagamentos (pagamento_id),
  valor_centavos integer not null check (valor_centavos > 0),
  motivo text not null,
  criado_em timestamptz not null default now(),
  devolvido_em timestamptz
);
create index pedido_devolucoes_pedido on public.pedido_devolucoes (pedido_id);

create table public.pedido_emails (
  id bigint generated always as identity primary key,
  pedido_id bigint not null references public.pedidos (id),
  tipo text not null check (tipo in ('pago', 'pronto', 'cancelado', 'nao_deu')),
  referencia text not null default '',
  criado_em timestamptz not null default now(),
  enviado_em timestamptz,
  tentativas integer not null default 0,
  ultimo_erro text,
  unique (pedido_id, tipo, referencia)
);

do $$
declare
  tabela text;
begin
  foreach tabela in array array['pedido_eventos', 'pedido_devolucoes', 'pedido_emails'] loop
    execute format('alter table public.%I enable row level security', tabela);
    execute format('revoke all on public.%I from anon, authenticated', tabela);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Ajudantes internos
-- ---------------------------------------------------------------------------

create function public.pedido_exigir_ativo()
returns void language plpgsql stable set search_path = '' as $$
begin
  if not public.eh_usuario_ativo() then
    raise exception 'Você não tem permissão para acessar esta página.';
  end if;
end;
$$;

create function public.pedido_exigir_administrador()
returns void language plpgsql stable set search_path = '' as $$
begin
  if not public.eh_administrador() then
    raise exception 'Só o administrador pode fazer isso.';
  end if;
end;
$$;

create function public.pedido_evento(p_pedido bigint, p_texto text)
returns void language sql security definer set search_path = '' as $$
  insert into public.pedido_eventos (pedido_id, usuario_id, texto) values (p_pedido, auth.uid(), p_texto)
$$;

create function public.enfileirar_email(p_pedido bigint, p_tipo text, p_referencia text default '')
returns void language sql security definer set search_path = '' as $$
  insert into public.pedido_emails (pedido_id, tipo, referencia) values (p_pedido, p_tipo, coalesce(p_referencia, ''))
  on conflict (pedido_id, tipo, referencia) do nothing
$$;

-- O pedido travado para mudar de situação; "O pedido mudou" quando não está numa das esperadas.
create function public.pedido_travar(p_pedido bigint, p_situacoes text[])
returns public.pedidos language plpgsql security definer set search_path = '' as $$
declare
  v public.pedidos;
begin
  select * into v from public.pedidos where id = p_pedido for update;
  if not found or not (v.situacao::text = any (p_situacoes)) then
    raise exception 'O pedido mudou: atualize a página.';
  end if;
  return v;
end;
$$;

create function public.pedido_atrasado(p public.pedidos)
returns boolean language sql stable set search_path = '' as $$
  select p.situacao = 'pronto' and p.pronto_em < now() - interval '7 days'
$$;

-- ---------------------------------------------------------------------------
-- Tela Pedidos (P3, P4)
-- ---------------------------------------------------------------------------

create function public.pedidos_do_painel(p_aba text)
returns table (id bigint, numero bigint, cliente_nome text, itens integer, total_centavos integer, pago_em timestamptz,
  situacao text, atrasado boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.pedido_exigir_ativo();
  return query
  select pe.id, pe.numero, pe.cliente_nome, (select count(*)::integer from public.pedido_itens i where i.pedido_id = pe.id),
    pe.total_centavos, pe.pago_em, pe.situacao::text, public.pedido_atrasado(pe)
  from public.pedidos pe
  where case coalesce(p_aba, 'separar')
      when 'prontos' then pe.situacao = 'pronto' and not public.pedido_atrasado(pe)
      when 'atrasados' then public.pedido_atrasado(pe)
      when 'retirados' then pe.situacao = 'retirado'
      when 'cancelados' then pe.situacao in ('cancelado', 'devolvido')
      else pe.situacao = 'pago'
    end
  order by
    case when coalesce(p_aba, 'separar') in ('retirados', 'cancelados') then null else pe.pago_em end asc nulls last,
    pe.pago_em desc nulls last, pe.id desc;
end;
$$;

create function public.contagens_pedidos()
returns table (separar integer, prontos integer, atrasados integer)
language sql stable security definer set search_path = '' as $$
  select
    case when public.eh_usuario_ativo() then (select count(*) from public.pedidos where situacao = 'pago') else 0 end::integer,
    case when public.eh_usuario_ativo() then (select count(*) from public.pedidos p where p.situacao = 'pronto' and not public.pedido_atrasado(p)) else 0 end::integer,
    case when public.eh_usuario_ativo() then (select count(*) from public.pedidos p where public.pedido_atrasado(p)) else 0 end::integer
$$;

-- O pedido inteiro para o painel (P6, P8). O código vai para o servidor tentar de novo e-mails e
-- devoluções; a tela não mostra.
create function public.pedido_do_painel(p_numero bigint)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_resultado jsonb;
begin
  perform public.pedido_exigir_ativo();
  select jsonb_build_object(
    'id', pe.id, 'numero', pe.numero, 'codigo', pe.codigo, 'situacao', pe.situacao, 'atrasado', public.pedido_atrasado(pe),
    'total_centavos', pe.total_centavos, 'forma_pagamento', pe.forma_pagamento, 'pago_em', pe.pago_em, 'pronto_em', pe.pronto_em,
    'retirado_em', pe.retirado_em, 'motivo_cancelamento', pe.motivo_cancelamento,
    'cliente', jsonb_build_object('nome', pe.cliente_nome, 'email', pe.cliente_email, 'celular', pe.cliente_celular),
    'itens', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', i.id, 'nome', p.nome, 'detalhe', concat_ws(' · ', nullif(v.nome, ''), f.nome),
        'foto', (select fo.caminho from public.fotos fo where fo.produto_id = p.id order by fo.ordem, fo.criado_em limit 1),
        'quantidade', i.quantidade, 'total_centavos', i.total_centavos,
        'separado', i.separado_em is not null, 'faltou', i.faltou_em is not null,
        'falta_devolvida', exists (select 1 from public.pedido_devolucoes d
          where d.pedido_id = pe.id and d.motivo = 'item:' || i.id and d.devolvido_em is not null)
      ) order by i.id), '[]'::jsonb)
      from public.pedido_itens i
      join public.formas_venda f on f.id = i.forma_venda_id
      join public.variacoes v on v.id = i.variacao_id
      join public.produtos p on p.id = v.produto_id
      where i.pedido_id = pe.id),
    'historico', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'quando', e.quando, 'quem', coalesce(u.nome, case when e.usuario_id is null then 'Loja online' end), 'texto', e.texto)
        order by e.quando, e.id), '[]'::jsonb)
      from public.pedido_eventos e left join public.usuarios u on u.id = e.usuario_id
      where e.pedido_id = pe.id),
    'devolucao_pendente', exists (select 1 from public.pedido_devolucoes d where d.pedido_id = pe.id and d.devolvido_em is null)
      or exists (select 1 from public.pedido_pagamentos pp where pp.pedido_id = pe.id and pp.devolver and pp.devolvido_em is null),
    'devolvido_centavos', coalesce((select sum(d.valor_centavos) from public.pedido_devolucoes d
      where d.pedido_id = pe.id and d.devolvido_em is not null), 0),
    'email_pendente', exists (select 1 from public.pedido_emails m where m.pedido_id = pe.id and m.enviado_em is null)
  ) into v_resultado
  from public.pedidos pe
  where pe.numero = p_numero and pe.situacao <> 'aguardando_pagamento';
  return v_resultado;
end;
$$;

-- ---------------------------------------------------------------------------
-- Separar, pronto e entregar (P6, P7, P12): a equipe
-- ---------------------------------------------------------------------------

create function public.marcar_separado(p_item bigint, p_separado boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_pedido bigint;
begin
  perform public.pedido_exigir_ativo();
  select pedido_id into v_pedido from public.pedido_itens where id = p_item;
  perform public.pedido_travar(v_pedido, array['pago']);
  update public.pedido_itens set
    separado_em = case when p_separado then now() end,
    separado_por = case when p_separado then auth.uid() end
  where id = p_item and faltou_em is null;
end;
$$;

create function public.marcar_pronto(p_pedido bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.pedido_exigir_ativo();
  perform public.pedido_travar(p_pedido, array['pago']);
  if exists (select 1 from public.pedido_itens where pedido_id = p_pedido and separado_em is null and faltou_em is null) then
    raise exception 'Marque todos os produtos antes de avisar o cliente.';
  end if;
  update public.pedidos set situacao = 'pronto', pronto_em = now(), pronto_por = auth.uid() where id = p_pedido;
  perform public.pedido_evento(p_pedido, 'Pronto para retirar · cliente avisado');
  perform public.enfileirar_email(p_pedido, 'pronto');
end;
$$;

create function public.entregar_pedido(p_pedido bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.pedido_exigir_ativo();
  perform public.pedido_travar(p_pedido, array['pronto']);
  update public.pedidos set situacao = 'retirado', retirado_em = now(), retirado_por = auth.uid() where id = p_pedido;
  perform public.pedido_evento(p_pedido, 'Retirado no balcão');
end;
$$;

-- O pagamento aprovado do pedido (o que não foi mandado devolver inteiro).
create function public.pagamento_do_pedido(p_pedido bigint)
returns text language sql stable security definer set search_path = '' as $$
  select pp.pagamento_id from public.pedido_pagamentos pp
  where pp.pedido_id = p_pedido and pp.status = 'approved' and not pp.devolver
  order by pp.atualizado_em limit 1
$$;

-- ---------------------------------------------------------------------------
-- Faltou (P9 a P11) e cancelar e devolver (P13 a P15): o administrador
-- ---------------------------------------------------------------------------

create function public.marcar_falta(p_item bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_item record;
  v_pedido public.pedidos;
begin
  perform public.pedido_exigir_administrador();
  select i.*, p.nome as produto into v_item
  from public.pedido_itens i join public.variacoes v on v.id = i.variacao_id join public.produtos p on p.id = v.produto_id
  where i.id = p_item;
  v_pedido := public.pedido_travar(v_item.pedido_id, array['pago']);
  if v_item.faltou_em is not null then
    raise exception 'O pedido mudou: atualize a página.';
  end if;
  update public.pedido_itens set faltou_em = now(), faltou_por = auth.uid(), separado_em = null, separado_por = null where id = p_item;
  insert into public.pedido_devolucoes (pedido_id, pagamento_id, valor_centavos, motivo)
  values (v_pedido.id, public.pagamento_do_pedido(v_pedido.id), v_item.total_centavos, 'item:' || p_item);
  perform public.pedido_evento(v_pedido.id, 'Faltou: ' || v_item.produto || ' · devolver R$ '
    || replace(to_char(v_item.total_centavos / 100.0, 'FM999999990.00'), '.', ','));
  perform public.enfileirar_email(v_pedido.id, 'nao_deu', p_item::text);
  if not exists (select 1 from public.pedido_itens where pedido_id = v_pedido.id and faltou_em is null) then
    update public.pedidos set situacao = 'devolvido', devolvido_em = now(), motivo_devolucao = 'Não deu para separar'
    where id = v_pedido.id;
  end if;
end;
$$;

create function public.cancelar_pedido(p_pedido bigint, p_motivo text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_motivo text := trim(coalesce(p_motivo, ''));
  v_pedido public.pedidos;
  v_variacao record;
  v_mov record;
  v_falta bigint;
  v_parte bigint;
  v_nova bigint;
  v_devolver bigint;
begin
  perform public.pedido_exigir_administrador();
  if char_length(v_motivo) not between 3 and 300 then
    raise exception 'Informe o motivo do cancelamento.';
  end if;
  v_pedido := public.pedido_travar(p_pedido, array['pago', 'pronto']);

  -- O que não faltou volta ao estoque, nos lotes de onde saiu, com o custo da saída.
  perform public.travar_saldos(array(select distinct i.variacao_id from public.pedido_itens i where i.pedido_id = p_pedido order by 1));
  for v_variacao in
    select i.variacao_id, sum(i.quantidade_base)::bigint as quantidade
    from public.pedido_itens i where i.pedido_id = p_pedido and i.faltou_em is null
    group by i.variacao_id order by i.variacao_id
  loop
    v_falta := v_variacao.quantidade;
    for v_mov in
      select m.id, m.lote_id, -m.quantidade as saiu from public.movimentacoes m
      where m.tipo = 'venda_site' and m.origem = 'pedido' and m.origem_id = p_pedido::text and m.variacao_id = v_variacao.variacao_id
      order by m.id desc
    loop
      exit when v_falta = 0;
      v_parte := least(v_falta, v_mov.saiu);
      v_nova := public.movimentar_lote(v_mov.lote_id, 'devolucao_site', v_parte, 'Pedido do site nº ' || v_pedido.numero || ' cancelado',
        auth.uid(), 'pedido', p_pedido::text);
      insert into public.movimentacoes_custos (movimentacao_id, custo_unitario)
      select v_nova, c.custo_unitario from public.movimentacoes_custos c where c.movimentacao_id = v_mov.id;
      v_falta := v_falta - v_parte;
    end loop;
  end loop;

  -- Volta o que ainda não foi devolvido.
  v_devolver := v_pedido.total_centavos - coalesce((select sum(valor_centavos) from public.pedido_devolucoes where pedido_id = p_pedido), 0);
  if v_devolver > 0 then
    insert into public.pedido_devolucoes (pedido_id, pagamento_id, valor_centavos, motivo)
    values (p_pedido, public.pagamento_do_pedido(p_pedido), v_devolver, 'cancelado');
  end if;

  update public.pedidos set situacao = 'cancelado', cancelado_em = now(), cancelado_por = auth.uid(), motivo_cancelamento = v_motivo
  where id = p_pedido;
  perform public.pedido_evento(p_pedido, 'Cancelado: ' || v_motivo);
  perform public.enfileirar_email(p_pedido, 'cancelado');
end;
$$;

create function public.faltas_do_site()
returns table (item_id bigint, numero bigint, produto text, detalhe text, quantidade bigint, faltou_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.pedido_exigir_administrador();
  return query
  select i.id, pe.numero, p.nome, concat_ws(' · ', nullif(v.nome, ''), f.nome), i.quantidade, i.faltou_em
  from public.pedido_itens i
  join public.pedidos pe on pe.id = i.pedido_id
  join public.formas_venda f on f.id = i.forma_venda_id
  join public.variacoes v on v.id = i.variacao_id
  join public.produtos p on p.id = v.produto_id
  where i.faltou_em is not null and i.falta_conferida_em is null
  order by i.faltou_em;
end;
$$;

create function public.conferir_falta(p_item bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.pedido_exigir_administrador();
  update public.pedido_itens set falta_conferida_em = now(), falta_conferida_por = auth.uid()
  where id = p_item and faltou_em is not null and falta_conferida_em is null;
end;
$$;

-- ---------------------------------------------------------------------------
-- Devoluções parciais e e-mails (P15 a P17): só o servidor
-- ---------------------------------------------------------------------------

create function public.devolucoes_a_fazer(p_pedido bigint)
returns table (devolucao_id bigint, pagamento_id text, valor_centavos integer)
language sql stable security definer set search_path = '' as $$
  select d.id, d.pagamento_id, d.valor_centavos from public.pedido_devolucoes d
  where d.pedido_id = p_pedido and d.devolvido_em is null order by d.id
$$;

create function public.marcar_devolucao_feita(p_devolucao bigint)
returns void language sql security definer set search_path = '' as $$
  update public.pedido_devolucoes set devolvido_em = now() where id = p_devolucao and devolvido_em is null
$$;

create function public.emails_pendentes(p_pedido bigint)
returns table (id bigint, tipo text, referencia text, para text, nome text, numero bigint, codigo uuid, total_centavos integer,
  itens jsonb, detalhe jsonb)
language sql stable security definer set search_path = '' as $$
  select m.id, m.tipo, m.referencia, pe.cliente_email, split_part(trim(pe.cliente_nome), ' ', 1), pe.numero, pe.codigo, pe.total_centavos,
    (select coalesce(jsonb_agg(jsonb_build_object('nome', p.nome, 'detalhe', concat_ws(' · ', nullif(v.nome, ''), f.nome),
        'quantidade', i.quantidade, 'total_centavos', i.total_centavos) order by i.id), '[]'::jsonb)
     from public.pedido_itens i join public.formas_venda f on f.id = i.forma_venda_id
     join public.variacoes v on v.id = i.variacao_id join public.produtos p on p.id = v.produto_id
     where i.pedido_id = pe.id),
    case
      when m.tipo = 'nao_deu' and m.referencia <> '' then (
        select jsonb_build_object('item', p.nome, 'valor_centavos', i.total_centavos)
        from public.pedido_itens i join public.variacoes v on v.id = i.variacao_id join public.produtos p on p.id = v.produto_id
        where i.id = m.referencia::bigint)
      when m.tipo = 'nao_deu' then jsonb_build_object('valor_centavos', pe.total_centavos)
      when m.tipo = 'cancelado' then jsonb_build_object('motivo', pe.motivo_cancelamento, 'valor_centavos',
        coalesce((select sum(d.valor_centavos) from public.pedido_devolucoes d where d.pedido_id = pe.id and d.motivo = 'cancelado'), 0))
      else '{}'::jsonb
    end
  from public.pedido_emails m join public.pedidos pe on pe.id = m.pedido_id
  where m.pedido_id = p_pedido and m.enviado_em is null
  order by m.id
$$;

create function public.marcar_email(p_email bigint, p_enviado boolean, p_erro text)
returns void language sql security definer set search_path = '' as $$
  update public.pedido_emails set
    tentativas = tentativas + 1,
    enviado_em = case when p_enviado then now() else enviado_em end,
    ultimo_erro = case when p_enviado then null else left(p_erro, 500) end
  where id = p_email
$$;

-- ---------------------------------------------------------------------------
-- Procurar pedido (P20): número e e-mail da compra
-- ---------------------------------------------------------------------------

create function public.procurar_pedido(p_numero bigint, p_email text)
returns uuid language sql stable security definer set search_path = '' as $$
  select codigo from public.pedidos where numero = p_numero and cliente_email = lower(trim(coalesce(p_email, '')))
$$;

-- Pagamento aprovado (3.2) passa a gravar o histórico e pôr os e-mails na fila (P16).
create or replace function public.registrar_pagamento_site(
  p_pedido bigint,
  p_pagamento text,
  p_status text,
  p_valor_centavos integer,
  p_tipo text,
  p_link_pix text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido public.pedidos;
  v_anterior public.pedido_pagamentos;
  v_forma public.forma_pagamento;
  v_item record;
begin
  select * into v_pedido from public.pedidos where id = p_pedido for update;
  if not found then
    raise exception 'Pedido não encontrado.';
  end if;
  v_forma := case p_tipo when 'pix' then 'pix' when 'bank_transfer' then 'pix' when 'credit_card' then 'cartao_credito' end;

  -- O mesmo pagamento já aprovado antes: nada muda de novo (só a devolução que ainda falta).
  select * into v_anterior from public.pedido_pagamentos where pagamento_id = p_pagamento for update;
  if found and v_anterior.status = 'approved' then
    return case when v_anterior.devolver and v_anterior.devolvido_em is null then 'devolver' else 'nada' end;
  end if;

  insert into public.pedido_pagamentos (pagamento_id, pedido_id, status, valor_centavos, forma, link_pix)
  values (p_pagamento, p_pedido, coalesce(p_status, ''), p_valor_centavos, v_forma, p_link_pix)
  on conflict (pagamento_id) do update set
    status = excluded.status,
    valor_centavos = excluded.valor_centavos,
    forma = excluded.forma,
    link_pix = coalesce(excluded.link_pix, public.pedido_pagamentos.link_pix),
    atualizado_em = now();

  if p_status is distinct from 'approved' then
    return 'nada';
  end if;

  -- Segundo pagamento ou valor diferente: devolve; o pedido não muda.
  if v_pedido.situacao <> 'aguardando_pagamento' or p_valor_centavos is distinct from v_pedido.total_centavos then
    update public.pedido_pagamentos set devolver = true where pagamento_id = p_pagamento;
    return 'devolver';
  end if;

  -- R10: trava os saldos das variações do pedido, na mesma ordem do balcão, antes de conferir.
  perform public.travar_saldos(array(
    select distinct i.variacao_id from public.pedido_itens i where i.pedido_id = p_pedido order by 1));

  if exists (
    select 1 from (
      select i.variacao_id, sum(i.quantidade_base) as pedido
      from public.pedido_itens i where i.pedido_id = p_pedido group by i.variacao_id
    ) x
    where x.pedido > public.saldo_vendavel_site(x.variacao_id)
  ) then
    update public.pedidos set situacao = 'devolvido', devolvido_em = now(), motivo_devolucao = 'Não deu para separar'
    where id = p_pedido;
    update public.pedido_pagamentos set devolver = true where pagamento_id = p_pagamento;
    perform public.pedido_evento(p_pedido, 'Pago, mas não deu para separar: devolver o valor inteiro');
    perform public.enfileirar_email(p_pedido, 'nao_deu');
    return 'devolver';
  end if;

  for v_item in
    select i.variacao_id, sum(i.quantidade_base)::bigint as quantidade
    from public.pedido_itens i where i.pedido_id = p_pedido group by i.variacao_id order by i.variacao_id
  loop
    perform public.retirar_fefo_site(
      v_item.variacao_id, v_item.quantidade, 'Venda no site, pedido nº ' || v_pedido.numero, p_pedido::text);
  end loop;

  update public.pedidos set situacao = 'pago', pago_em = now(), forma_pagamento = v_forma where id = p_pedido;
  perform public.pedido_evento(p_pedido, 'Pago pelo site');
  perform public.enfileirar_email(p_pedido, 'pago');
  return 'pago';
end;
$$;
-- A página do cliente mostra as situações da retirada (P20).
create or replace function public.pedido_publico(p_codigo uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'numero', pe.numero,
    'primeiro_nome', split_part(trim(pe.cliente_nome), ' ', 1),
    'total_centavos', pe.total_centavos,
    'forma_pagamento', pe.forma_pagamento,
    'pago_em', pe.pago_em,
    'expira_em', pe.expira_em,
    'link_pix', ult.link_pix,
    'pronto_em', pe.pronto_em,
    'motivo_cancelamento', pe.motivo_cancelamento,
    'devolvido_centavos', coalesce((select sum(d.valor_centavos) from public.pedido_devolucoes d
      where d.pedido_id = pe.id and d.devolvido_em is not null), 0),
    'devolucao_pendente', exists (
      select 1 from public.pedido_pagamentos dp
      where dp.pedido_id = pe.id and dp.devolver and dp.devolvido_em is null)
      or exists (select 1 from public.pedido_devolucoes d where d.pedido_id = pe.id and d.devolvido_em is null),
    'situacao', case
      when pe.situacao = 'pago' then 'pago'
      when pe.situacao = 'devolvido' then 'devolvido'
      when pe.situacao = 'pronto' and pe.pronto_em < now() - interval '7 days' then 'atrasado'
      when pe.situacao in ('pronto', 'retirado', 'cancelado') then pe.situacao::text
      when ult.status in ('pending', 'in_process') then 'esperando_pix'
      when pe.expira_em < now() then 'nao_pago'
      when ult.status = 'rejected' then 'recusado'
      else 'aguardando'
    end,
    'itens', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'prefixo', left(p.id::text, 8),
        'nome', p.nome,
        'detalhe', concat_ws(' · ', nullif(v.nome, ''), f.nome),
        'quantidade', i.quantidade,
        'total_centavos', i.total_centavos) order by i.id), '[]'::jsonb)
      from public.pedido_itens i
      join public.formas_venda f on f.id = i.forma_venda_id
      join public.variacoes v on v.id = i.variacao_id
      join public.produtos p on p.id = v.produto_id
      where i.pedido_id = pe.id)
  )
  from public.pedidos pe
  left join lateral (
    select pp.status, pp.link_pix from public.pedido_pagamentos pp
    where pp.pedido_id = pe.id order by pp.atualizado_em desc, pp.pagamento_id desc limit 1
  ) ult on true
  where pe.codigo = p_codigo
$$;
-- Mais pedidos: os pedidos prontos e retirados continuam contando.
create or replace function public.vitrine_produtos(
  p_secao uuid default null,
  p_termo text default null,
  p_so_disponiveis boolean default false,
  p_aptidoes text[] default '{}',
  p_ordem text default 'mais_pedidos',
  p_limite integer default 24,
  p_deslocamento integer default 0
)
returns table (id uuid, prefixo text, nome text, detalhe text, foto text, preco_centavos integer, disponivel boolean, total bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with recursive secao as (
    select c.id from public.categorias c where c.id = p_secao
    union all
    select filha.id from public.categorias filha join secao s on filha.categoria_pai_id = s.id
  ),
  termo as (
    select nullif(public.vitrine_normalizar(left(p_termo, 100)), '') as t
  ),
  formas as (
    select * from public.vitrine_formas()
  ),
  produto as (
    select
      p.id, p.nome, p.criado_em,
      melhor.nome as detalhe,
      melhor.preco_centavos as preco,
      exists (select 1 from formas f where f.produto_id = p.id and f.disponivel) as disponivel,
      (select fo.caminho from public.fotos fo where fo.produto_id = p.id order by fo.ordem, fo.criado_em limit 1) as foto,
      (select count(distinct vi.venda_id)
       from public.venda_itens vi
       join public.vendas ve on ve.id = vi.venda_id
       join public.variacoes vv on vv.id = vi.variacao_id
       where vv.produto_id = p.id and ve.situacao <> 'cancelada' and ve.vendida_em >= now() - interval '90 days')
      + (select count(distinct pi.pedido_id)
         from public.pedido_itens pi
         join public.pedidos pe on pe.id = pi.pedido_id
         join public.variacoes vp on vp.id = pi.variacao_id
         where vp.produto_id = p.id and pe.situacao in ('pago', 'pronto', 'retirado') and pe.pago_em >= now() - interval '90 days') as vendas
    from public.produtos p
    cross join termo
    cross join lateral (
      select f.nome, f.preco_centavos from formas f where f.produto_id = p.id
      order by f.disponivel desc, f.preco_centavos, f.nome limit 1
    ) melhor
    where (p_secao is null or exists (
            select 1 from public.produto_categorias pc where pc.produto_id = p.id and pc.categoria_id in (select s.id from secao s)))
      and ('forno' <> all (p_aptidoes) or p.apto_forno)
      and ('freezer' <> all (p_aptidoes) or p.apto_freezer)
      and ('microondas' <> all (p_aptidoes) or p.apto_microondas)
      and ('alimento' <> all (p_aptidoes) or p.apto_alimento)
      and (termo.t is null or exists (
        select 1 from public.variacoes v
        where v.produto_id = p.id and v.ativa and (
          strpos(public.vitrine_normalizar(p.nome || ' ' || v.nome), termo.t) > 0
          or lower(v.codigo_interno) = termo.t
          or v.codigo_barras = termo.t
          or exists (select 1 from public.formas_venda fb where fb.variacao_id = v.id and fb.codigo_barras = termo.t)
          or (char_length(termo.t) >= 4
              and extensions.word_similarity(termo.t, public.vitrine_normalizar(p.nome || ' ' || v.nome)) >= 0.5)
        )))
  )
  select pr.id, left(pr.id::text, 8), pr.nome, pr.detalhe, pr.foto, pr.preco, pr.disponivel, count(*) over ()
  from produto pr
  where not p_so_disponiveis or pr.disponivel
  order by
    case when p_ordem = 'menor_preco' then pr.preco end asc nulls last,
    case when p_ordem = 'maior_preco' then pr.preco end desc nulls last,
    case when p_ordem = 'nome' then pr.nome end asc,
    case when coalesce(p_ordem, '') not in ('menor_preco', 'maior_preco', 'nome') then pr.vendas end desc,
    pr.criado_em desc, pr.nome
  limit greatest(least(coalesce(p_limite, 24), 200), 0)
  offset greatest(coalesce(p_deslocamento, 0), 0)
$$;
-- Início: pedidos para separar (todos) e atrasados (administrador) (P4).
drop function public.avisos_inicio();

create function public.avisos_inicio()
returns table (
  vencendo integer,
  faixa_maior integer,
  vencidos integer,
  abaixo_minimo integer,
  solicitacoes_pendentes integer,
  conferencia_em timestamptz,
  conferencia_divergencias integer,
  notas_aguardando integer,
  vendas_sem_saldo integer,
  caixas_com_diferenca integer,
  caixa_aberto_desde timestamptz,
  pedidos_separar integer,
  pedidos_atrasados integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  with alertas as (
    select a.tipo from public.alertas_estoque() a
  ),
  ultima as (
    select executada_em, jsonb_array_length(divergencias) as quantas
    from public.verificacoes_integridade
    order by id desc
    limit 1
  )
  select
    (select count(*) from alertas where alertas.tipo = 'vencendo')::integer,
    (select max(d) from public.configuracoes c, unnest(c.dias_alerta_validade) as d where c.id = 1)::integer,
    (select count(*) from alertas where alertas.tipo = 'vencido')::integer,
    (select count(*) from alertas where alertas.tipo = 'abaixo_minimo')::integer,
    (select count(*) from public.solicitacoes_ajuste where situacao = 'pendente')::integer,
    (select executada_em from ultima),
    (select quantas from ultima)::integer,
    (select count(*) from public.notas_entrada where situacao = 'aguardando_administrador')::integer,
    case when public.eh_administrador() then (
      select count(*) from public.venda_itens i join public.vendas v on v.id = i.venda_id
      where i.quantidade_sem_saldo_base > 0 and i.conferido_em is null and v.situacao = 'concluida'
    ) else 0 end::integer,
    -- A tabela de caixas só abre para o administrador: para os outros, zero.
    (select count(*) from public.caixas c
      where c.situacao = 'fechado' and c.conferido_em is null
        and exists (select 1 from public.linhas_do_fechamento(c) l where l.diferenca_centavos <> 0))::integer,
    (select a.aberto_em from public.caixa_aberto() a
      where (a.aberto_em at time zone 'America/Sao_Paulo')::date < public.hoje_sp()),
    (select cp.separar from public.contagens_pedidos() cp),
    case when public.eh_administrador() then (select cp.atrasados from public.contagens_pedidos() cp) else 0 end
$$;
-- ---------------------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------------------

do $$
declare
  f text;
begin
  foreach f in array array[
    'pedido_exigir_ativo()', 'pedido_exigir_administrador()', 'pedido_evento(bigint, text)', 'enfileirar_email(bigint, text, text)',
    'pedido_travar(bigint, text[])', 'pagamento_do_pedido(bigint)', 'devolucoes_a_fazer(bigint)', 'marcar_devolucao_feita(bigint)',
    'emails_pendentes(bigint)', 'marcar_email(bigint, boolean, text)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'pedidos_do_painel(text)', 'contagens_pedidos()', 'pedido_do_painel(bigint)', 'marcar_separado(bigint, boolean)',
    'marcar_pronto(bigint)', 'entregar_pedido(bigint)', 'marcar_falta(bigint)', 'cancelar_pedido(bigint, text)',
    'faltas_do_site()', 'conferir_falta(bigint)', 'pedido_atrasado(public.pedidos)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;

revoke execute on function public.procurar_pedido(bigint, text) from public;
grant execute on function public.procurar_pedido(bigint, text) to anon, authenticated;
