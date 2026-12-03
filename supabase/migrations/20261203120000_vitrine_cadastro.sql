-- Fase 3.1: o cadastro para o site.
-- Validade mínima para venda online e dados da loja em Configurações; descrição da seção;
-- porções fixas de granel (forma comum com fator em gramas, marcada como porção).

alter table public.configuracoes
  add column dias_validade_minima_site integer not null default 30
    check (dias_validade_minima_site between 0 and 365),
  add column loja_endereco text check (loja_endereco is null or char_length(loja_endereco) <= 200),
  add column loja_horario text check (loja_horario is null or char_length(loja_horario) <= 200),
  add column loja_contato text check (loja_contato is null or char_length(loja_contato) <= 200);

alter table public.categorias
  add column descricao text not null default '' check (char_length(descricao) <= 300);

-- Porção: a loja pesa e embala antes (ex.: "Porção de 100 g", fator 100). Só em produto por peso.
alter table public.formas_venda
  add column porcao boolean not null default false,
  add constraint formas_venda_porcao_nao_granel check (not (porcao and peso_variavel));

-- Por peso: granel ou porção; por unidade: nem granel nem porção. Mesma trava de antes contra duas abas.
create or replace function public.formas_venda_combinam_com_produto()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_tipo public.tipo_venda;
begin
  select p.tipo_venda into v_tipo
  from public.produtos p join public.variacoes v on v.produto_id = p.id
  where v.id = new.variacao_id
  for share of p;

  if new.peso_variavel and v_tipo <> 'peso' then
    raise exception 'Só produto vendido por peso tem forma a granel.';
  end if;
  if new.porcao and v_tipo <> 'peso' then
    raise exception 'Só produto vendido por peso tem porção.';
  end if;
  if not new.peso_variavel and not new.porcao and v_tipo = 'peso' then
    raise exception 'Produto vendido por peso só tem forma a granel.';
  end if;
  return new;
end;
$$;

drop trigger formas_venda_combinam_com_produto on public.formas_venda;
create trigger formas_venda_combinam_com_produto
  before insert or update of peso_variavel, porcao, variacao_id on public.formas_venda
  for each row execute function public.formas_venda_combinam_com_produto();

create or replace function public.tipo_venda_combina_com_formas()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.tipo_venda is distinct from old.tipo_venda and exists (
    select 1 from public.formas_venda f join public.variacoes v on v.id = f.variacao_id
    where v.produto_id = new.id
      and case when new.tipo_venda = 'peso' then not (f.peso_variavel or f.porcao)
               else f.peso_variavel or f.porcao end
  ) then
    raise exception 'Não dá para mudar o tipo de venda: há formas de venda que não combinam com ele.';
  end if;
  return new;
end;
$$;
