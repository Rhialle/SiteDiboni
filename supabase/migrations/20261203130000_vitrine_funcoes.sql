-- Fase 3.1: o catálogo público do site. O visitante (anon) continua sem ler tabela nenhuma;
-- estas funções (security definer) devolvem só o que é público. Nunca custo, saldo, lote, NCM ou CEST.

create extension if not exists pg_trgm with schema extensions;

-- Saldo que o site pode vender: os lotes da variação; com validade, só os que ainda têm
-- pelo menos os dias mínimos de Configurações. A 3.2 usa a mesma regra para escolher os lotes.
create function public.saldo_vendavel_site(p_variacao uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(s.quantidade), 0)::bigint
  from public.saldos s
  join public.lotes l on l.id = s.lote_id
  join public.variacoes v on v.id = s.variacao_id
  join public.produtos p on p.id = v.produto_id
  where s.variacao_id = p_variacao
    and (not p.controla_validade
         or l.validade >= public.hoje_sp() + (select c.dias_validade_minima_site from public.configuracoes c where c.id = 1))
$$;

-- Formas que o site mostra: produto ativo, variação ativa, forma ativa que não é granel pesado na hora.
create function public.vitrine_formas()
returns table (produto_id uuid, variacao_id uuid, forma_id uuid, nome text, fator bigint, preco_centavos integer, disponivel boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select v.produto_id, v.id, f.id, f.nome, f.fator, f.preco_centavos, sv.saldo >= f.fator
  from public.produtos_com_situacao p
  join public.variacoes v on v.produto_id = p.id and v.ativa
  join public.formas_venda f on f.variacao_id = v.id and f.ativa and not f.peso_variavel
  cross join lateral (select public.saldo_vendavel_site(v.id) as saldo) sv
  where p.situacao = 'ativo'
$$;

-- Texto de busca: sem acento e em minúsculas.
create function public.vitrine_normalizar(p_texto text)
returns text
language sql
stable
set search_path = ''
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, lower(trim(coalesce(p_texto, ''))))
$$;

create function public.vitrine_secoes()
returns table (id uuid, prefixo text, nome text, descricao text, pai_id uuid, ordem integer, produtos integer)
language sql
stable
security definer
set search_path = ''
as $$
  with recursive publicos as (
    select distinct f.produto_id from public.vitrine_formas() f
  ),
  arvore as (
    select c.id, c.id as raiz from public.categorias c
    union all
    select filha.id, a.raiz from public.categorias filha join arvore a on filha.categoria_pai_id = a.id
  ),
  contagem as (
    select a.raiz, count(distinct pc.produto_id)::integer as produtos
    from arvore a
    join public.produto_categorias pc on pc.categoria_id = a.id
    join publicos pu on pu.produto_id = pc.produto_id
    group by a.raiz
  )
  select c.id, left(c.id::text, 8), c.nome, c.descricao, c.categoria_pai_id, c.ordem, ct.produtos
  from public.categorias c
  join contagem ct on ct.raiz = c.id
  where ct.produtos > 0
  order by c.ordem, c.nome
$$;

create function public.vitrine_loja()
returns table (endereco text, horario text, contato text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.loja_endereco, c.loja_horario, c.loja_contato from public.configuracoes c where c.id = 1
$$;

create function public.vitrine_produtos(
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
       where vv.produto_id = p.id and ve.situacao <> 'cancelada' and ve.vendida_em >= now() - interval '90 days') as vendas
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

-- Até 3 nomes de produto parecidos com o que foi digitado, para "Confira a escrita".
create function public.vitrine_parecidos(p_termo text)
returns table (termo text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.nome
  from public.produtos p
  where p.id in (select f.produto_id from public.vitrine_formas() f)
    and extensions.similarity(public.vitrine_normalizar(left(p_termo, 100)), public.vitrine_normalizar(p.nome)) >= 0.2
  order by extensions.similarity(public.vitrine_normalizar(left(p_termo, 100)), public.vitrine_normalizar(p.nome)) desc, p.nome
  limit 3
$$;

-- A página do produto, pelos 8 primeiros caracteres do id. Nulo se não for um produto do site.
create function public.vitrine_produto(p_prefixo text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_resultado jsonb;
begin
  if p_prefixo is null or p_prefixo !~ '^[0-9a-f]{8}$' then
    return null;
  end if;

  select p.id into v_id
  from public.produtos p
  where p.id::text like p_prefixo || '%'
    and exists (select 1 from public.vitrine_formas() f where f.produto_id = p.id)
  order by p.id
  limit 1;
  if v_id is null then
    return null;
  end if;

  with recursive formas as (
    select * from public.vitrine_formas()
  ),
  caminhos as (
    select pc.categoria_id as folha, c.id, c.nome, c.categoria_pai_id, 0 as nivel
    from public.produto_categorias pc join public.categorias c on c.id = pc.categoria_id
    where pc.produto_id = v_id
    union all
    select ca.folha, mae.id, mae.nome, mae.categoria_pai_id, ca.nivel + 1
    from caminhos ca join public.categorias mae on mae.id = ca.categoria_pai_id
  ),
  folha as (
    select ca.folha from caminhos ca group by ca.folha order by max(ca.nivel) desc, ca.folha limit 1
  )
  select jsonb_build_object(
    'id', p.id,
    'nome', p.nome,
    'descricao', p.descricao,
    'tipo_venda', p.tipo_venda,
    'aptidoes', to_jsonb(array_remove(array[
      case when p.apto_forno then 'forno' end,
      case when p.apto_freezer then 'freezer' end,
      case when p.apto_microondas then 'microondas' end,
      case when p.apto_alimento then 'alimento' end], null)),
    'trilha', coalesce((
      select jsonb_agg(jsonb_build_object('prefixo', left(ca.id::text, 8), 'nome', ca.nome) order by ca.nivel desc)
      from caminhos ca where ca.folha = (select fo.folha from folha fo)), '[]'::jsonb),
    'fotos', coalesce((
      select jsonb_agg(fo.caminho order by fo.ordem, fo.criado_em) from public.fotos fo where fo.produto_id = p.id), '[]'::jsonb),
    'variacoes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', v.id,
        'nome', v.nome,
        'atributos', v.atributos,
        'codigo_interno', v.codigo_interno,
        'medidas', jsonb_build_object('comprimento_mm', v.comprimento_mm, 'largura_mm', v.largura_mm,
                                      'altura_mm', v.altura_mm, 'capacidade_ml', v.capacidade_ml),
        'disponivel', exists (select 1 from formas f where f.variacao_id = v.id and f.disponivel),
        'formas', (
          select jsonb_agg(jsonb_build_object(
            'id', f.forma_id, 'nome', f.nome, 'fator', f.fator, 'preco_centavos', f.preco_centavos, 'disponivel', f.disponivel,
            'faixas', coalesce((
              select jsonb_agg(jsonb_build_object('quantidade_minima', fx.quantidade_minima, 'preco_centavos', fx.preco_centavos)
                               order by fx.quantidade_minima)
              from public.faixas_preco fx where fx.forma_venda_id = f.forma_id), '[]'::jsonb))
            order by f.fator, f.nome)
          from formas f where f.variacao_id = v.id)
      ) order by v.criado_em, v.nome)
      from public.variacoes v
      where v.produto_id = p.id and exists (select 1 from formas f where f.variacao_id = v.id)), '[]'::jsonb),
    'combina', coalesce((
      select jsonb_agg(jsonb_build_object(
        'prefixo', left(o.id::text, 8),
        'nome', o.nome,
        'foto', (select fo.caminho from public.fotos fo where fo.produto_id = o.id order by fo.ordem, fo.criado_em limit 1),
        'preco_centavos', (select f.preco_centavos from formas f where f.produto_id = o.id
                           order by f.disponivel desc, f.preco_centavos limit 1),
        'disponivel', exists (select 1 from formas f where f.produto_id = o.id and f.disponivel)
      ) order by o.nome)
      from public.produtos o
      where o.id <> p.id
        and exists (select 1 from formas f where f.produto_id = o.id)
        and exists (
          select 1 from public.compatibilidades co
          join public.variacoes va on va.id = co.variacao_a_id
          join public.variacoes vb on vb.id = co.variacao_b_id
          where (va.produto_id = p.id and vb.produto_id = o.id) or (vb.produto_id = p.id and va.produto_id = o.id))), '[]'::jsonb)
  ) into v_resultado
  from public.produtos p
  where p.id = v_id;

  return v_resultado;
end;
$$;

revoke execute on function public.saldo_vendavel_site(uuid) from public, anon, authenticated;
revoke execute on function public.vitrine_formas() from public, anon, authenticated;
revoke execute on function public.vitrine_normalizar(text) from public, anon, authenticated;
revoke execute on function public.vitrine_secoes() from public;
revoke execute on function public.vitrine_loja() from public;
revoke execute on function public.vitrine_produtos(uuid, text, boolean, text[], text, integer, integer) from public;
revoke execute on function public.vitrine_parecidos(text) from public;
revoke execute on function public.vitrine_produto(text) from public;
grant execute on function public.vitrine_secoes() to anon, authenticated;
grant execute on function public.vitrine_loja() to anon, authenticated;
grant execute on function public.vitrine_produtos(uuid, text, boolean, text[], text, integer, integer) to anon, authenticated;
grant execute on function public.vitrine_parecidos(text) to anon, authenticated;
grant execute on function public.vitrine_produto(text) to anon, authenticated;
