-- Loja online (fase 3.2): pedidos do site. A sacola é cotada no banco (vitrine_sacola); o pedido
-- recalcula o preço e confere o saldo do site (S7, S8); o pagamento aprovado tira do estoque só dos
-- lotes que contam para o site (V8a, S11), uma vez só (S13), e manda devolver quando falta produto
-- (G5, S12), quando é um segundo pagamento ou quando o valor não bate (S13).
-- Só o servidor cria pedidos e registra pagamentos (cliente administrador); o visitante cota a
-- sacola e lê a página do pedido pelo código secreto.

create sequence public.pedidos_numero start 1001;

create table public.pedidos (
  id bigint generated always as identity primary key,
  numero bigint not null unique default nextval('public.pedidos_numero'),
  codigo uuid not null unique default gen_random_uuid(),
  cliente_nome text not null check (char_length(trim(cliente_nome)) between 2 and 100),
  cliente_email text not null check (char_length(cliente_email) <= 200 and cliente_email like '%_@_%'),
  cliente_celular text not null check (cliente_celular ~ '^[0-9]{10,11}$'),
  cliente_cpf text not null check (cliente_cpf ~ '^[0-9]{11}$'),
  aceitou_politica_em timestamptz not null,
  total_centavos integer not null check (total_centavos > 0),
  situacao public.situacao_pedido not null default 'aguardando_pagamento',
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null,
  pago_em timestamptz,
  forma_pagamento public.forma_pagamento check (forma_pagamento in ('pix', 'cartao_credito')),
  devolvido_em timestamptz,
  motivo_devolucao text,
  check ((situacao = 'pago') = (pago_em is not null)),
  check ((situacao = 'devolvido') = (devolvido_em is not null))
);

-- A sequência do número pertence à coluna, como a das vendas (os testes limpam com "restart identity").
alter sequence public.pedidos_numero owned by public.pedidos.numero;

create table public.pedido_itens (
  id bigint generated always as identity primary key,
  pedido_id bigint not null references public.pedidos (id),
  variacao_id uuid not null references public.variacoes (id),
  forma_venda_id uuid not null references public.formas_venda (id),
  quantidade bigint not null check (quantidade between 1 and 999),
  quantidade_base bigint not null check (quantidade_base > 0),
  preco_unitario_centavos integer not null check (preco_unitario_centavos >= 0),
  total_centavos integer not null check (total_centavos >= 0)
);

create index pedido_itens_pedido on public.pedido_itens (pedido_id);
create index pedido_itens_variacao on public.pedido_itens (variacao_id);

create table public.pedido_pagamentos (
  pagamento_id text primary key check (char_length(pagamento_id) between 1 and 60),
  pedido_id bigint not null references public.pedidos (id),
  status text not null,
  valor_centavos integer,
  forma public.forma_pagamento,
  link_pix text,
  devolver boolean not null default false,
  devolvido_em timestamptz,
  atualizado_em timestamptz not null default now()
);

create index pedido_pagamentos_pedido on public.pedido_pagamentos (pedido_id, atualizado_em desc);

-- Ninguém lê nem grava direto (S6): tudo passa pelas funções abaixo.
do $$
declare
  tabela text;
begin
  foreach tabela in array array['pedidos', 'pedido_itens', 'pedido_pagamentos'] loop
    execute format('alter table public.%I enable row level security', tabela);
    execute format('revoke all on public.%I from anon, authenticated', tabela);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- CPF pelos dígitos verificadores
-- ---------------------------------------------------------------------------

create function public.cpf_valido(p_cpf text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  d integer[];
  soma integer;
  resto integer;
  i integer;
begin
  if p_cpf is null or p_cpf !~ '^[0-9]{11}$' or p_cpf ~ '^(.)\1{10}$' then
    return false;
  end if;
  select array_agg(substr(p_cpf, n, 1)::integer order by n) into d from generate_series(1, 11) n;
  soma := 0;
  for i in 1..9 loop
    soma := soma + d[i] * (11 - i);
  end loop;
  resto := (soma * 10) % 11;
  if resto = 10 then resto := 0; end if;
  if resto <> d[10] then
    return false;
  end if;
  soma := 0;
  for i in 1..10 loop
    soma := soma + d[i] * (12 - i);
  end loop;
  resto := (soma * 10) % 11;
  if resto = 10 then resto := 0; end if;
  return resto = d[11];
end;
$$;

-- ---------------------------------------------------------------------------
-- A sacola (S2 a S4): preço pela faixa, dica da faixa seguinte e a situação de cada linha, sem
-- nunca devolver a quantidade em estoque (G2).
-- ---------------------------------------------------------------------------

create function public.vitrine_sacola(p_itens jsonb)
returns table (
  ordem integer, forma_id uuid, prefixo text, nome text, detalhe text, foto text, quantidade bigint,
  preco_unitario_centavos integer, total_centavos integer, proxima_quantidade bigint, proximo_preco_centavos integer,
  situacao text
)
language sql
stable
security definer
set search_path = ''
as $$
  with entrada as (
    select i.ordem::integer as ordem,
      case when (i.item ->> 'forma_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        then (i.item ->> 'forma_id')::uuid end as forma_id,
      case when (i.item ->> 'quantidade') ~ '^[1-9][0-9]{0,2}$' then (i.item ->> 'quantidade')::bigint end as quantidade
    from jsonb_array_elements(case when jsonb_typeof(p_itens) = 'array' then p_itens else '[]'::jsonb end)
      with ordinality as i (item, ordem)
    where i.ordem <= 50
  ),
  linhas as (
    select e.ordem, e.forma_id, e.quantidade, f.variacao_id, f.fator, f.nome as forma_nome,
      v.nome as variacao_nome, p.id as produto_id, p.nome as produto_nome
    from entrada e
    left join public.formas_venda f on f.id = e.forma_id
    left join public.variacoes v on v.id = f.variacao_id
    left join public.produtos p on p.id = v.produto_id
  ),
  site as (
    select * from public.vitrine_formas_de(array(select distinct l.produto_id from linhas l where l.produto_id is not null))
  ),
  saldo as (
    select l.variacao_id, public.saldo_vendavel_site(l.variacao_id) as saldo
    from (select distinct variacao_id from linhas where variacao_id is not null) l
  ),
  cotadas as (
    select l.*, s.forma_id is not null as no_site, sa.saldo,
      sum(coalesce(l.quantidade, 0) * coalesce(l.fator, 0)) over (partition by l.variacao_id) as pedido_da_variacao
    from linhas l
    left join site s on s.forma_id = l.forma_id
    left join saldo sa on sa.variacao_id = l.variacao_id
  )
  select c.ordem, c.forma_id, left(c.produto_id::text, 8), c.produto_nome,
    concat_ws(' · ', nullif(c.variacao_nome, ''), c.forma_nome),
    (select fo.caminho from public.fotos fo where fo.produto_id = c.produto_id order by fo.ordem, fo.criado_em limit 1),
    c.quantidade, pl.preco_unitario_centavos, pl.total_centavos, prox.quantidade_minima::bigint, prox.preco_centavos,
    case
      when not c.no_site or c.quantidade is null then 'fora'
      when coalesce(c.saldo, 0) < c.fator then 'esgotado'
      when c.pedido_da_variacao > coalesce(c.saldo, 0) then 'sem_quantidade'
      else 'ok'
    end
  from cotadas c
  left join lateral public.preco_da_linha(c.forma_id, c.quantidade) pl on c.no_site and c.quantidade is not null
  left join lateral (
    select fx.quantidade_minima, fx.preco_centavos from public.faixas_preco fx
    where fx.forma_venda_id = c.forma_id and fx.quantidade_minima > c.quantidade
    order by fx.quantidade_minima limit 1
  ) prox on c.no_site
  order by c.ordem
$$;

-- ---------------------------------------------------------------------------
-- Criar o pedido (S5, S7, S8): chamado só pelo servidor.
-- ---------------------------------------------------------------------------

create function public.criar_pedido(p_itens jsonb, p_cliente jsonb, p_total_centavos integer)
returns table (pedido_id bigint, numero bigint, codigo uuid)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_nome text := trim(coalesce(p_cliente ->> 'nome', ''));
  v_email text := lower(trim(coalesce(p_cliente ->> 'email', '')));
  v_celular text := regexp_replace(coalesce(p_cliente ->> 'celular', ''), '\D', '', 'g');
  v_cpf text := regexp_replace(coalesce(p_cliente ->> 'cpf', ''), '\D', '', 'g');
  v_linhas jsonb;
  v_total bigint;
  v_id bigint;
  v_numero bigint;
  v_codigo uuid;
begin
  if coalesce(jsonb_typeof(p_itens), '') <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'A sacola está vazia.';
  end if;
  if jsonb_array_length(p_itens) > 50 or exists (
    select 1 from jsonb_array_elements(p_itens) x where coalesce(x ->> 'quantidade', '') !~ '^[1-9][0-9]{0,2}$'
  ) then
    raise exception 'Informe uma quantidade de 1 a 999.';
  end if;
  if char_length(v_nome) not between 2 and 100 then
    raise exception 'Informe o nome de quem vai retirar.';
  end if;
  if char_length(v_email) > 200 or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Confira o e-mail.';
  end if;
  if v_celular !~ '^[0-9]{10,11}$' then
    raise exception 'Informe o celular com DDD.';
  end if;
  if not public.cpf_valido(v_cpf) then
    raise exception 'Confira o CPF.';
  end if;
  if (p_cliente -> 'aceitou_politica') is distinct from 'true'::jsonb then
    raise exception 'Para continuar, aceite a política de privacidade.';
  end if;

  select jsonb_agg(to_jsonb(s)) into v_linhas from public.vitrine_sacola(p_itens) s;
  if exists (select 1 from jsonb_array_elements(v_linhas) l where l ->> 'situacao' <> 'ok') then
    raise exception 'Falta produto: confira a sacola.';
  end if;
  select sum((l ->> 'total_centavos')::bigint) into v_total from jsonb_array_elements(v_linhas) l;
  if v_total is distinct from p_total_centavos::bigint then
    raise exception 'Os preços mudaram: confira a sacola.';
  end if;

  insert into public.pedidos (cliente_nome, cliente_email, cliente_celular, cliente_cpf, aceitou_politica_em, total_centavos, expira_em)
  values (v_nome, v_email, v_celular, v_cpf, now(), v_total, now() + interval '30 minutes')
  returning id, pedidos.numero, pedidos.codigo into v_id, v_numero, v_codigo;

  insert into public.pedido_itens (pedido_id, variacao_id, forma_venda_id, quantidade, quantidade_base, preco_unitario_centavos, total_centavos)
  select v_id, f.variacao_id, f.id, (l ->> 'quantidade')::bigint, (l ->> 'quantidade')::bigint * f.fator,
    (l ->> 'preco_unitario_centavos')::integer, (l ->> 'total_centavos')::integer
  from jsonb_array_elements(v_linhas) with ordinality as x (l, n)
  join public.formas_venda f on f.id = (l ->> 'forma_id')::uuid
  order by x.n;

  pedido_id := v_id;
  numero := v_numero;
  codigo := v_codigo;
  return next;
end;
$$;

-- ---------------------------------------------------------------------------
-- Saída do estoque da venda do site (V8a): pelo vencimento, só dos lotes que contam para o site,
-- com o custo médio do momento (como a V9 do balcão), feita pela "Loja online".
-- ---------------------------------------------------------------------------

create function public.retirar_fefo_site(p_variacao uuid, p_quantidade bigint, p_motivo text, p_origem_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_falta bigint := p_quantidade;
  v_controla boolean;
  v_minimo date;
  v_custo numeric;
  v_lote record;
  v_parte bigint;
  v_mov bigint;
begin
  select p.controla_validade into v_controla
  from public.variacoes v join public.produtos p on p.id = v.produto_id where v.id = p_variacao;
  select public.hoje_sp() + c.dias_validade_minima_site into v_minimo from public.configuracoes c where c.id = 1;
  select custo_medio into v_custo from public.custos_variacao where variacao_id = p_variacao;

  for v_lote in
    select s.lote_id as id, s.quantidade as saldo
    from public.saldos s join public.lotes l on l.id = s.lote_id
    where s.variacao_id = p_variacao and s.quantidade > 0
      and (not v_controla or l.validade >= v_minimo)
    order by l.validade nulls last, l.criado_em, l.id
  loop
    exit when v_falta = 0;
    v_parte := least(v_falta, v_lote.saldo);
    v_mov := public.movimentar_lote(
      v_lote.id, 'venda_site', -v_parte, p_motivo, '00000000-0000-0000-0000-000000000000', 'pedido', p_origem_id);
    if v_custo is not null then
      insert into public.movimentacoes_custos (movimentacao_id, custo_unitario) values (v_mov, v_custo);
    end if;
    v_falta := v_falta - v_parte;
  end loop;

  if v_falta > 0 then
    raise exception 'Saldo do site insuficiente.';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- O pagamento (S10 a S15): chamado só pelo servidor, com o que o Mercado Pago respondeu.
-- Devolve 'pago', 'devolver' (o servidor pede a devolução ao Mercado Pago) ou 'nada'.
-- ---------------------------------------------------------------------------

create function public.registrar_pagamento_site(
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
  return 'pago';
end;
$$;

create function public.marcar_pagamento_devolvido(p_pagamento text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.pedido_pagamentos set devolvido_em = now(), atualizado_em = now()
  where pagamento_id = p_pagamento and devolvido_em is null
$$;

-- ---------------------------------------------------------------------------
-- A página do pedido (S16): pelo código secreto, sem e-mail, celular, CPF, lote, saldo ou custo.
-- ---------------------------------------------------------------------------

create function public.pedido_publico(p_codigo uuid)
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

-- ---------------------------------------------------------------------------
-- Mais pedidos (S18): os pedidos pagos do site contam como as vendas do balcão.
-- ---------------------------------------------------------------------------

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
         where vp.produto_id = p.id and pe.situacao = 'pago' and pe.pago_em >= now() - interval '90 days') as vendas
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

-- ---------------------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------------------

revoke execute on function public.cpf_valido(text) from public, anon, authenticated;
revoke execute on function public.criar_pedido(jsonb, jsonb, integer) from public, anon, authenticated;
revoke execute on function public.retirar_fefo_site(uuid, bigint, text, text) from public, anon, authenticated;
revoke execute on function public.registrar_pagamento_site(bigint, text, text, integer, text, text) from public, anon, authenticated;
revoke execute on function public.marcar_pagamento_devolvido(text) from public, anon, authenticated;
revoke execute on function public.vitrine_sacola(jsonb) from public;
revoke execute on function public.pedido_publico(uuid) from public;
grant execute on function public.vitrine_sacola(jsonb) to anon, authenticated;
grant execute on function public.pedido_publico(uuid) to anon, authenticated;
