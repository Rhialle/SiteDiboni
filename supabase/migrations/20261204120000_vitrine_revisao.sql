-- Fase 3.1, revisão final:
-- 1) a lista do painel e a planilha ignoram as porções (cuidadas só na ficha do produto);
-- 2) a vitrine calcula o saldo vendável de uma vez (agrupado), e não variação por variação;
-- 3) as aptidões de uma seção numa consulta só.

-- A lista do painel: "a partir de R$ X/kg" é o preço do kg, não o da porção.
create or replace function public.buscar_produtos(
  p_termo text default null,
  p_categoria uuid default null,
  p_situacao text default null,
  p_tipo_venda public.tipo_venda default null,
  p_controla_validade boolean default null,
  p_etiqueta uuid default null,
  p_limite integer default 50,
  p_deslocamento integer default 0
)
returns table (
  id uuid,
  nome text,
  situacao text,
  tipo_venda public.tipo_venda,
  variacoes integer,
  menor_preco_centavos integer,
  total bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with recursive arvore as (
    -- A categoria escolhida e todas as que estão dentro dela.
    select c.id from public.categorias c where c.id = p_categoria
    union all
    select c.id from public.categorias c join arvore a on c.categoria_pai_id = a.id
  ),
  termo as (
    select extensions.unaccent('extensions.unaccent'::regdictionary, lower(trim(coalesce(p_termo, '')))) as texto
  )
  select
    p.id,
    p.nome,
    p.situacao,
    p.tipo_venda,
    (select count(*)::integer from public.variacoes v where v.produto_id = p.id),
    (
      select min(f.preco_centavos) from public.formas_venda f join public.variacoes v on v.id = f.variacao_id
      where v.produto_id = p.id and v.ativa and f.ativa and not f.porcao
    ),
    count(*) over ()
  from public.produtos_com_situacao p
  cross join termo
  where (
      termo.texto = ''
      or extensions.unaccent('extensions.unaccent'::regdictionary, lower(p.nome)) like '%' || termo.texto || '%'
      or exists (
        select 1 from public.variacoes v
        where v.produto_id = p.id and (lower(v.codigo_interno) = termo.texto or v.codigo_barras = termo.texto)
      )
      or exists (
        select 1 from public.fornecedor_itens fi
        join public.fornecedores fo on fo.id = fi.fornecedor_id
        join public.variacoes v on v.id = fi.variacao_id
        where v.produto_id = p.id
          and extensions.unaccent('extensions.unaccent'::regdictionary, lower(fo.nome)) like '%' || termo.texto || '%'
      )
    )
    and (p_categoria is null or exists (
      select 1 from public.produto_categorias pc
      where pc.produto_id = p.id and pc.categoria_id in (select a.id from arvore a)
    ))
    and (p_situacao is null or p.situacao = p_situacao)
    and (p_tipo_venda is null or p.tipo_venda = p_tipo_venda)
    and (p_controla_validade is null or p.controla_validade = p_controla_validade)
    and (p_etiqueta is null or exists (
      select 1 from public.produto_etiquetas pe where pe.produto_id = p.id and pe.etiqueta_id = p_etiqueta
    ))
  order by p.nome
  limit p_limite offset p_deslocamento
$$;

-- A planilha exportada não traz as porções.
create or replace function public.catalogo_para_planilha()
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_resultado jsonb;
begin
  if not public.eh_administrador() then
    raise exception 'Você não tem permissão para acessar esta página.';
  end if;

  with recursive caminhos (id, caminho) as (
    select c.id, c.nome::text from public.categorias c where c.categoria_pai_id is null
    union all
    select c.id, k.caminho || ' > ' || c.nome from public.categorias c join caminhos k on k.id = c.categoria_pai_id
  ),
  por_produto as (
    select
      p.id,
      coalesce((
        select jsonb_agg(k.caminho order by k.caminho)
        from public.produto_categorias pc join caminhos k on k.id = pc.categoria_id
        where pc.produto_id = p.id
      ), '[]') as categorias,
      coalesce((
        select jsonb_agg(e.nome order by e.nome)
        from public.produto_etiquetas pe join public.etiquetas e on e.id = pe.etiqueta_id
        where pe.produto_id = p.id
      ), '[]') as materiais,
      exists (
        select 1 from public.movimentacoes m join public.variacoes v on v.id = m.variacao_id where v.produto_id = p.id
      ) as tem_movimentacoes,
      exists (
        select 1 from public.saldos s join public.variacoes v on v.id = s.variacao_id
        where v.produto_id = p.id and s.quantidade > 0
      ) as tem_saldo
    from public.produtos p
  )
  select jsonb_build_object(
    'variacoes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'produto_id', p.id,
        'produto', p.nome,
        'variacao', v.nome,
        'codigo_interno', v.codigo_interno,
        'codigo_barras', v.codigo_barras,
        'ncm', p.ncm,
        'categorias', pp.categorias,
        'materiais', pp.materiais,
        'tipo_venda', p.tipo_venda,
        'controla_validade', p.controla_validade,
        'apto_forno', p.apto_forno,
        'apto_freezer', p.apto_freezer,
        'apto_microondas', p.apto_microondas,
        'apto_alimento', p.apto_alimento,
        'estoque_minimo', v.estoque_minimo,
        'comprimento_mm', v.comprimento_mm,
        'largura_mm', v.largura_mm,
        'altura_mm', v.altura_mm,
        'capacidade_ml', v.capacidade_ml,
        'tem_movimentacoes', pp.tem_movimentacoes,
        'tem_saldo', pp.tem_saldo,
        'tem_formas', exists (select 1 from public.formas_venda f where f.variacao_id = v.id)
      ) order by p.nome, v.codigo_interno)
      from public.variacoes v
      join public.produtos p on p.id = v.produto_id
      join por_produto pp on pp.id = p.id
    ), '[]'),
    'formas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'codigo_interno', v.codigo_interno,
        'forma', f.nome,
        'fator', f.fator,
        'preco_centavos', f.preco_centavos,
        'faixas', coalesce((
          select jsonb_agg(jsonb_build_object('quantidade_minima', fx.quantidade_minima, 'preco_centavos', fx.preco_centavos)
            order by fx.quantidade_minima)
          from public.faixas_preco fx where fx.forma_venda_id = f.id
        ), '[]')
      ) order by v.codigo_interno, f.nome)
      from public.formas_venda f
      join public.variacoes v on v.id = f.variacao_id
      where f.ativa and not f.porcao
    ), '[]')
  ) into v_resultado;

  return v_resultado;
end;
$$;

-- A importação nunca casa uma linha com uma porção nem desativa as porções.
create or replace function public.importar_planilha(dados jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_produto jsonb;
  v_variacao jsonb;
  v_item jsonb;
  v_forma jsonb;
  v_texto text;
  v_nivel text;
  v_pai uuid;
  v_categoria uuid;
  v_material uuid;
  v_produto_id uuid;
  v_variacao_id uuid;
  v_dono uuid;
  v_forma_id uuid;
  v_codigo text;
  v_nome text;
  v_peso boolean;
  v_categorias uuid[];
  v_materiais uuid[];
  v_nomes text[];
begin
  if not public.eh_administrador() then
    raise exception 'Você não tem permissão para acessar esta página.';
  end if;
  -- Uma importação de cada vez.
  perform pg_advisory_xact_lock(hashtext('public.importar_planilha'));

  -- Antes de tudo, esvazia o código de barras das variações que vão trocar de código: assim dois
  -- códigos trocados entre si (até entre produtos diferentes) não esbarram na repetição no meio.
  update public.variacoes v set codigo_barras = null
  from (
    select public.normalizar_codigo_interno(x ->> 'codigo_interno') as codigo, nullif(x ->> 'codigo_barras', '') as barras
    from jsonb_array_elements(coalesce(dados -> 'produtos', '[]')) p, jsonb_array_elements(coalesce(p -> 'variacoes', '[]')) x
  ) n
  where v.codigo_interno = n.codigo and v.codigo_barras is not null and v.codigo_barras is distinct from n.barras;

  for v_produto in select value from jsonb_array_elements(coalesce(dados -> 'produtos', '[]')) loop
    -- Categorias: cada nível do caminho "Bolos > Caixas" é achado pelo nome dentro do pai, ou criado.
    v_categorias := '{}';
    for v_texto in select value from jsonb_array_elements_text(coalesce(v_produto -> 'categorias', '[]')) loop
      v_pai := null;
      foreach v_nivel in array regexp_split_to_array(v_texto, '>') loop
        v_nivel := trim(v_nivel);
        select c.id into v_categoria from public.categorias c
        where c.categoria_pai_id is not distinct from v_pai and lower(c.nome) = lower(v_nivel);
        if not found then
          insert into public.categorias (nome, categoria_pai_id) values (v_nivel, v_pai) returning id into v_categoria;
        end if;
        v_pai := v_categoria;
      end loop;
      v_categorias := v_categorias || v_pai;
    end loop;

    v_materiais := '{}';
    for v_texto in select value from jsonb_array_elements_text(coalesce(v_produto -> 'materiais', '[]')) loop
      select e.id into v_material from public.etiquetas e where lower(e.nome) = lower(trim(v_texto));
      if not found then
        insert into public.etiquetas (nome) values (trim(v_texto)) returning id into v_material;
      end if;
      v_materiais := v_materiais || v_material;
    end loop;

    v_produto_id := nullif(v_produto ->> 'id', '')::uuid;
    if v_produto_id is null then
      insert into public.produtos (nome, ncm, tipo_venda, controla_validade, apto_forno, apto_freezer, apto_microondas, apto_alimento)
      values (
        trim(v_produto ->> 'nome'), nullif(v_produto ->> 'ncm', ''), (v_produto ->> 'tipo_venda')::public.tipo_venda,
        (v_produto ->> 'controla_validade')::boolean, (v_produto ->> 'apto_forno')::boolean, (v_produto ->> 'apto_freezer')::boolean,
        (v_produto ->> 'apto_microondas')::boolean, (v_produto ->> 'apto_alimento')::boolean)
      returning id into v_produto_id;
    else
      update public.produtos p set
        nome = n.nome, ncm = n.ncm, tipo_venda = n.tipo_venda, controla_validade = n.controla_validade,
        apto_forno = n.apto_forno, apto_freezer = n.apto_freezer, apto_microondas = n.apto_microondas, apto_alimento = n.apto_alimento
      from (select
        trim(v_produto ->> 'nome') as nome, nullif(v_produto ->> 'ncm', '') as ncm,
        (v_produto ->> 'tipo_venda')::public.tipo_venda as tipo_venda, (v_produto ->> 'controla_validade')::boolean as controla_validade,
        (v_produto ->> 'apto_forno')::boolean as apto_forno, (v_produto ->> 'apto_freezer')::boolean as apto_freezer,
        (v_produto ->> 'apto_microondas')::boolean as apto_microondas, (v_produto ->> 'apto_alimento')::boolean as apto_alimento) n
      where p.id = v_produto_id
        and (p.nome, p.ncm, p.tipo_venda, p.controla_validade, p.apto_forno, p.apto_freezer, p.apto_microondas, p.apto_alimento)
          is distinct from (n.nome, n.ncm, n.tipo_venda, n.controla_validade, n.apto_forno, n.apto_freezer, n.apto_microondas, n.apto_alimento);
      if not exists (select 1 from public.produtos where id = v_produto_id) then
        raise exception 'Produto não encontrado. Recarregue e confira a planilha de novo.';
      end if;
    end if;

    -- A planilha manda: o produto fica só com as categorias e os materiais dela.
    delete from public.produto_categorias where produto_id = v_produto_id and categoria_id <> all (v_categorias);
    insert into public.produto_categorias (produto_id, categoria_id)
    select v_produto_id, c from unnest(v_categorias) c
    where not exists (select 1 from public.produto_categorias pc where pc.produto_id = v_produto_id and pc.categoria_id = c);
    delete from public.produto_etiquetas where produto_id = v_produto_id and etiqueta_id <> all (v_materiais);
    insert into public.produto_etiquetas (produto_id, etiqueta_id)
    select v_produto_id, e from unnest(v_materiais) e
    where not exists (select 1 from public.produto_etiquetas pe where pe.produto_id = v_produto_id and pe.etiqueta_id = e);

    for v_variacao in select value from jsonb_array_elements(coalesce(v_produto -> 'variacoes', '[]')) loop
      v_codigo := public.normalizar_codigo_interno(v_variacao ->> 'codigo_interno');
      v_nome := coalesce(nullif(trim(v_variacao ->> 'nome'), ''), 'Padrão');
      select v.id, v.produto_id into v_variacao_id, v_dono from public.variacoes v where v.codigo_interno = v_codigo;
      if not found then
        insert into public.variacoes
          (produto_id, nome, codigo_interno, codigo_barras, estoque_minimo, comprimento_mm, largura_mm, altura_mm, capacidade_ml)
        values (
          v_produto_id, v_nome, v_codigo, nullif(v_variacao ->> 'codigo_barras', ''),
          coalesce((v_variacao ->> 'estoque_minimo')::bigint, 0), (v_variacao ->> 'comprimento_mm')::integer,
          (v_variacao ->> 'largura_mm')::integer, (v_variacao ->> 'altura_mm')::integer, (v_variacao ->> 'capacidade_ml')::integer);
      elsif v_dono <> v_produto_id then
        raise exception 'Variação % não é do produto %.', v_codigo, (select p.nome from public.produtos p where p.id = v_produto_id);
      else
        update public.variacoes v set
          nome = n.nome, codigo_barras = n.codigo_barras, estoque_minimo = n.estoque_minimo,
          comprimento_mm = n.comprimento_mm, largura_mm = n.largura_mm, altura_mm = n.altura_mm, capacidade_ml = n.capacidade_ml
        from (select
          v_nome as nome, nullif(v_variacao ->> 'codigo_barras', '') as codigo_barras,
          coalesce((v_variacao ->> 'estoque_minimo')::bigint, 0) as estoque_minimo,
          (v_variacao ->> 'comprimento_mm')::integer as comprimento_mm, (v_variacao ->> 'largura_mm')::integer as largura_mm,
          (v_variacao ->> 'altura_mm')::integer as altura_mm, (v_variacao ->> 'capacidade_ml')::integer as capacidade_ml) n
        where v.id = v_variacao_id
          and (v.nome, v.codigo_barras, v.estoque_minimo, v.comprimento_mm, v.largura_mm, v.altura_mm, v.capacidade_ml)
            is distinct from (n.nome, n.codigo_barras, n.estoque_minimo, n.comprimento_mm, n.largura_mm, n.altura_mm, n.capacidade_ml);
      end if;
    end loop;
  end loop;

  -- Formas: a variação da lista fica só com estas. A forma é achada pelo nome (sem diferença de
  -- maiúsculas); no produto por peso, a forma única é a granel que já existe, mesmo com outro nome.
  for v_item in select value from jsonb_array_elements(coalesce(dados -> 'formas', '[]')) loop
    v_codigo := public.normalizar_codigo_interno(v_item ->> 'codigo_interno');
    select v.id, p.tipo_venda = 'peso' into v_variacao_id, v_peso
    from public.variacoes v join public.produtos p on p.id = v.produto_id
    where v.codigo_interno = v_codigo;
    if not found then
      raise exception 'Nenhuma variação com este código interno: %.', v_codigo;
    end if;

    v_nomes := '{}';
    for v_forma in select value from jsonb_array_elements(coalesce(v_item -> 'formas', '[]')) loop
      v_nome := trim(v_forma ->> 'nome');
      v_nomes := v_nomes || lower(v_nome);
      v_forma_id := null;
      if v_peso then
        select f.id into v_forma_id from public.formas_venda f where f.variacao_id = v_variacao_id and f.peso_variavel;
      end if;
      if v_forma_id is null then
        select f.id into v_forma_id from public.formas_venda f
        where f.variacao_id = v_variacao_id and not f.porcao and lower(trim(f.nome)) = lower(v_nome);
      end if;

      if v_forma_id is null then
        insert into public.formas_venda (variacao_id, nome, fator, preco_centavos, peso_variavel)
        values (v_variacao_id, v_nome, (v_forma ->> 'fator')::bigint, (v_forma ->> 'preco_centavos')::integer, v_peso)
        returning id into v_forma_id;
      else
        -- O nome só muda quando é outro (não por maiúsculas): o da granel trocado na planilha.
        update public.formas_venda f set
          nome = case when lower(trim(f.nome)) = lower(v_nome) then f.nome else v_nome end,
          fator = (v_forma ->> 'fator')::bigint, preco_centavos = (v_forma ->> 'preco_centavos')::integer,
          peso_variavel = v_peso, ativa = true
        where f.id = v_forma_id
          and (lower(trim(f.nome)), f.fator, f.preco_centavos, f.peso_variavel, f.ativa)
            is distinct from (lower(v_nome), (v_forma ->> 'fator')::bigint, (v_forma ->> 'preco_centavos')::integer, v_peso, true);
      end if;

      -- Faixas: ficam só as da lista.
      delete from public.faixas_preco fx
      where fx.forma_venda_id = v_forma_id
        and fx.quantidade_minima not in (
          select (x ->> 'quantidade_minima')::integer from jsonb_array_elements(coalesce(v_forma -> 'faixas', '[]')) x);
      insert into public.faixas_preco (forma_venda_id, quantidade_minima, preco_centavos)
      select v_forma_id, (x ->> 'quantidade_minima')::integer, (x ->> 'preco_centavos')::integer
      from jsonb_array_elements(coalesce(v_forma -> 'faixas', '[]')) x
      on conflict (forma_venda_id, quantidade_minima) do update set preco_centavos = excluded.preco_centavos
      where public.faixas_preco.preco_centavos is distinct from excluded.preco_centavos;
    end loop;

    -- A forma que sumiu da planilha é desativada, não apagada.
    update public.formas_venda f set ativa = false
    where f.variacao_id = v_variacao_id and f.ativa and not f.porcao and lower(trim(f.nome)) <> all (v_nomes);
  end loop;
end;
$$;

-- Formas que o site mostra, com o saldo vendável calculado de uma vez (agrupado por variação).
-- p_produtos nulo: o catálogo inteiro; senão, só esses produtos. Mesma regra de saldo_vendavel_site.
create function public.vitrine_formas_de(p_produtos uuid[])
returns table (produto_id uuid, variacao_id uuid, forma_id uuid, nome text, fator bigint, preco_centavos integer, disponivel boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with minimo as (
    select public.hoje_sp() + c.dias_validade_minima_site as data from public.configuracoes c where c.id = 1
  ),
  vendavel as (
    select s.variacao_id, sum(s.quantidade)::bigint as saldo
    from public.saldos s
    join public.lotes l on l.id = s.lote_id
    join public.variacoes v on v.id = s.variacao_id
    join public.produtos p on p.id = v.produto_id
    cross join minimo
    where (p_produtos is null or v.produto_id = any (p_produtos))
      and (not p.controla_validade or l.validade >= minimo.data)
    group by s.variacao_id
  )
  select v.produto_id, v.id, f.id, f.nome, f.fator, f.preco_centavos, coalesce(ve.saldo, 0) >= f.fator
  from public.produtos_com_situacao p
  join public.variacoes v on v.produto_id = p.id and v.ativa
  join public.formas_venda f on f.variacao_id = v.id and f.ativa and not f.peso_variavel
  left join vendavel ve on ve.variacao_id = v.id
  where p.situacao = 'ativo' and (p_produtos is null or p.id = any (p_produtos))
$$;

create or replace function public.vitrine_formas()
returns table (produto_id uuid, variacao_id uuid, forma_id uuid, nome text, fator bigint, preco_centavos integer, disponivel boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.vitrine_formas_de(null)
$$;

-- As aptidões que os produtos do site têm numa seção (com as subcategorias), para os filtros.
create function public.vitrine_aptidoes(p_secao uuid)
returns text[]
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
  produtos as (
    select p.* from public.produtos p
    where p.id in (select f.produto_id from public.vitrine_formas() f)
      and exists (select 1 from public.produto_categorias pc where pc.produto_id = p.id and pc.categoria_id in (select s.id from secao s))
  )
  select array_remove(array[
    case when bool_or(apto_forno) then 'forno' end,
    case when bool_or(apto_freezer) then 'freezer' end,
    case when bool_or(apto_microondas) then 'microondas' end,
    case when bool_or(apto_alimento) then 'alimento' end], null)
  from produtos
$$;

create or replace function public.vitrine_produto(p_prefixo text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_ids uuid[];
  v_resultado jsonb;
begin
  if p_prefixo is null or p_prefixo !~ '^[0-9a-f]{8}$' then
    return null;
  end if;

  select p.id into v_id
  from public.produtos p
  where p.id::text like p_prefixo || '%'
    and exists (select 1 from public.vitrine_formas_de(array[p.id]) f)
  order by p.id
  limit 1;
  if v_id is null then
    return null;
  end if;

  -- Só as formas deste produto e dos que combinam com ele (não o catálogo inteiro).
  select array_agg(distinct x.id) into v_ids from (
    select v_id as id
    union
    select case when va.produto_id = v_id then vb.produto_id else va.produto_id end
    from public.compatibilidades co
    join public.variacoes va on va.id = co.variacao_a_id
    join public.variacoes vb on vb.id = co.variacao_b_id
    where va.produto_id = v_id or vb.produto_id = v_id
  ) x;

  with recursive formas as (
    select * from public.vitrine_formas_de(v_ids)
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

revoke execute on function public.vitrine_formas_de(uuid[]) from public, anon, authenticated;
revoke execute on function public.vitrine_formas() from public, anon, authenticated;
revoke execute on function public.vitrine_aptidoes(uuid) from public;
grant execute on function public.vitrine_aptidoes(uuid) to anon, authenticated;
