-- Loja online (fase 3.3), revisão final:
-- - duas faltas do mesmo item ao mesmo tempo: o item é lido depois da trava do pedido (uma vale só);
-- - as saídas e as voltas do site só se mexem pelo pedido (o estorno do estoque recusa);
-- - o cliente vê o que faltou; o e-mail diz quando faltou tudo;
-- - cada e-mail é reservado antes de sair, para dois envios ao mesmo tempo não repetirem.

alter table public.pedido_emails add column reservado_ate timestamptz;

create or replace function public.marcar_falta(p_item bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_item record;
  v_pedido public.pedidos;
begin
  perform public.pedido_exigir_administrador();
  -- Trava o pedido antes de ler o item: a segunda falta ao mesmo tempo espera e vê a primeira.
  v_pedido := public.pedido_travar((select pedido_id from public.pedido_itens where id = p_item), array['pago']);
  select i.*, p.nome as produto into v_item
  from public.pedido_itens i join public.variacoes v on v.id = i.variacao_id join public.produtos p on p.id = v.produto_id
  where i.id = p_item;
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
create or replace function public.estornar_movimentacao(p_movimentacao bigint, p_motivo text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_original public.movimentacoes;
  v_custo_entrada numeric;
  v_saldo_total bigint;
  v_custo_medio numeric;
  v_novo_custo numeric;
  v_id bigint;
begin
  if not public.eh_administrador() then
    raise exception 'Você não tem permissão para acessar esta página.';
  end if;
  if char_length(trim(coalesce(p_motivo, ''))) = 0 then
    raise exception 'Informe o motivo.';
  end if;

  select * into v_original from public.movimentacoes where id = p_movimentacao;
  if not found then
    raise exception 'Movimentação não encontrada.';
  end if;
  if v_original.tipo = 'estorno' then
    raise exception 'Um estorno não pode ser estornado.';
  end if;
  if v_original.tipo in ('venda_site', 'devolucao_site') then
    raise exception 'Movimentação de venda do site só sai pelo cancelamento do pedido.';
  end if;
  if v_original.tipo in ('venda', 'entrada_venda_sem_saldo', 'entrada_troca')
     and current_setting('diboni.cancelando_venda', true) is distinct from 'sim' then
    raise exception 'Movimentação de venda só sai pelo cancelamento da venda.';
  end if;

  -- Trava os saldos antes de conferir: de dois estornos ao mesmo tempo, o segundo espera e vê o primeiro.
  perform public.travar_saldos(array[v_original.variacao_id]);
  if exists (select 1 from public.movimentacoes where estorno_de = p_movimentacao) then
    raise exception 'Esta movimentação já foi estornada.';
  end if;

  if v_original.tipo in ('entrada_nota', 'entrada_manual') then
    select custo_unitario into v_custo_entrada
    from public.movimentacoes_custos where movimentacao_id = p_movimentacao;
    select coalesce(sum(quantidade), 0) into v_saldo_total
    from public.saldos where variacao_id = v_original.variacao_id;
    select custo_medio into v_custo_medio
    from public.custos_variacao where variacao_id = v_original.variacao_id
    for update;
  end if;

  v_id := public.movimentar_lote(
    v_original.lote_id, 'estorno', -v_original.quantidade, trim(p_motivo), auth.uid(),
    p_estorno_de => p_movimentacao);

  -- R9: tira a entrada do custo médio. Com saldo restante zero, ou resultado negativo, fica o anterior.
  if v_custo_entrada is not null and v_custo_medio is not null and v_saldo_total - v_original.quantidade > 0 then
    v_novo_custo := round(
      (v_saldo_total * v_custo_medio - v_original.quantidade * v_custo_entrada) / (v_saldo_total - v_original.quantidade), 6);
    if v_novo_custo >= 0 then
      update public.custos_variacao
      set custo_medio = v_novo_custo, atualizado_em = now()
      where variacao_id = v_original.variacao_id;
    end if;
  end if;
  return v_id;
end;
$$;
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
        'total_centavos', i.total_centavos,
        'faltou', i.faltou_em is not null) order by i.id), '[]'::jsonb)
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
create or replace function public.emails_pendentes(p_pedido bigint)
returns table (id bigint, tipo text, referencia text, para text, nome text, numero bigint, codigo uuid, total_centavos integer,
  itens jsonb, detalhe jsonb)
language sql stable security definer set search_path = '' as $$
  select m.id, m.tipo, m.referencia, pe.cliente_email, split_part(trim(pe.cliente_nome), ' ', 1), pe.numero, pe.codigo, pe.total_centavos,
    (select coalesce(jsonb_agg(jsonb_build_object('nome', p.nome, 'detalhe', concat_ws(' · ', nullif(v.nome, ''), f.nome),
        'quantidade', i.quantidade, 'total_centavos', i.total_centavos, 'faltou', i.faltou_em is not null) order by i.id), '[]'::jsonb)
     from public.pedido_itens i join public.formas_venda f on f.id = i.forma_venda_id
     join public.variacoes v on v.id = i.variacao_id join public.produtos p on p.id = v.produto_id
     where i.pedido_id = pe.id),
    case
      when m.tipo = 'nao_deu' and m.referencia <> '' then (
        select jsonb_build_object('item', p.nome, 'valor_centavos', i.total_centavos,
          'todos_faltaram', not exists (select 1 from public.pedido_itens o where o.pedido_id = pe.id and o.faltou_em is null))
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
-- Reserva os e-mails pendentes do pedido para um envio (2 minutos); outro envio ao mesmo tempo não
-- pega os mesmos. O que falhar é liberado por marcar_email.
create function public.reservar_emails(p_pedido bigint)
returns table (id bigint, tipo text, referencia text, para text, nome text, numero bigint, codigo uuid, total_centavos integer,
  itens jsonb, detalhe jsonb)
language sql security definer set search_path = '' as $$
  with reservados as (
    update public.pedido_emails m set reservado_ate = now() + interval '2 minutes'
    where m.pedido_id = p_pedido and m.enviado_em is null and (m.reservado_ate is null or m.reservado_ate < now())
    returning m.id
  )
  select e.* from public.emails_pendentes(p_pedido) e where e.id in (select r.id from reservados r) order by e.id
$$;

create or replace function public.marcar_email(p_email bigint, p_enviado boolean, p_erro text)
returns void language sql security definer set search_path = '' as $$
  update public.pedido_emails set
    tentativas = tentativas + 1,
    enviado_em = case when p_enviado then now() else enviado_em end,
    ultimo_erro = case when p_enviado then null else left(p_erro, 500) end,
    reservado_ate = null
  where id = p_email
$$;

revoke execute on function public.reservar_emails(bigint) from public, anon, authenticated;
