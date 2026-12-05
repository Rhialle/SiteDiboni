-- Loja online (fase 3.2), revisão final: a página do pedido só diz "Devolvemos" quando a devolução já
-- saiu, e o servidor acha as devoluções que faltam para tentar de novo quando a página abre.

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
    'devolucao_pendente', exists (
      select 1 from public.pedido_pagamentos dp
      where dp.pedido_id = pe.id and dp.devolver and dp.devolvido_em is null),
    'situacao', case
      when pe.situacao = 'pago' then 'pago'
      when pe.situacao = 'devolvido' then 'devolvido'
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

-- Os pagamentos do pedido que o banco mandou devolver e que ainda não foram devolvidos.
create function public.devolucoes_pendentes(p_codigo uuid)
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select pp.pagamento_id
  from public.pedido_pagamentos pp join public.pedidos pe on pe.id = pp.pedido_id
  where pe.codigo = p_codigo and pp.devolver and pp.devolvido_em is null
  order by pp.atualizado_em
$$;

revoke execute on function public.devolucoes_pendentes(uuid) from public, anon, authenticated;
