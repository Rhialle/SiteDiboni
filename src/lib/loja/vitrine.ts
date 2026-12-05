import { connection } from "next/server"
import { cache } from "react"

import { criarClientePublico } from "@/lib/supabase/publico"

import { enderecoProduto, enderecoSecao } from "./endereco"
import type { Aptidao, FiltroVitrine } from "./filtro"

export type { Aptidao, FiltroVitrine } from "./filtro"

// Leitura do catálogo público (fase 3.1). Tudo é lido na hora: a disponibilidade precisa estar
// sempre atual (V9) e o catálogo muda direto no banco (planilha, testes).


export type Secao = {
  id: string
  prefixo: string
  nome: string
  descricao: string
  paiId: string | null
  ordem: number
  produtos: number
  endereco: string
}

export type ProdutoNaLista = {
  prefixo: string
  nome: string
  detalhe: string
  foto: string | null
  precoCentavos: number
  disponivel: boolean
  endereco: string
}


export type FormaNoSite = {
  id: string
  nome: string
  fator: number
  precoCentavos: number
  disponivel: boolean
  faixas: { quantidadeMinima: number; precoCentavos: number }[]
}

export type VariacaoNoSite = {
  id: string
  nome: string
  atributos: Record<string, string>
  codigoInterno: string
  medidas: { comprimentoMm: number | null; larguraMm: number | null; alturaMm: number | null; capacidadeMl: number | null }
  disponivel: boolean
  formas: FormaNoSite[]
}

export type ProdutoNoSite = {
  prefixo: string
  nome: string
  descricao: string
  tipoVenda: "unidade" | "peso"
  aptidoes: Aptidao[]
  trilha: { nome: string; endereco: string }[]
  fotos: string[]
  variacoes: VariacaoNoSite[]
  combina: ProdutoNaLista[]
}

export { urlDaFoto } from "./foto"

// cache(): o título da página e a página leem uma vez só por requisição.
export const secoes = cache(async (): Promise<Secao[]> => {
  await connection()
  const { data, error } = await criarClientePublico().rpc("vitrine_secoes")
  if (error) throw error
  return (data ?? []).map((s) => ({
    id: s.id,
    prefixo: s.prefixo,
    nome: s.nome,
    descricao: s.descricao ?? "",
    paiId: s.pai_id,
    ordem: s.ordem,
    produtos: s.produtos,
    endereco: enderecoSecao(s.prefixo, s.nome),
  }))
})

export type DadosDaLoja = {
  endereco: string | null
  horario: string | null
  contato: string | null
  razaoSocial: string | null
  cnpj: string | null
}

export async function dadosDaLoja(): Promise<DadosDaLoja> {
  await connection()
  const { data, error } = await criarClientePublico().rpc("vitrine_loja")
  if (error) throw error
  const linha = data?.[0]
  return {
    endereco: linha?.endereco ?? null,
    horario: linha?.horario ?? null,
    contato: linha?.contato ?? null,
    razaoSocial: linha?.razao_social ?? null,
    cnpj: linha?.cnpj ?? null,
  }
}

// O banco devolve no máximo 200 por consulta; acima disso, busca em pedaços.
const POR_CONSULTA = 200

export async function produtos(
  filtro: FiltroVitrine,
  deslocamento = 0,
): Promise<{ itens: ProdutoNaLista[]; total: number }> {
  // Disponibilidade sempre atual (V9): nada de cache aqui.
  await connection()
  const itens: ProdutoNaLista[] = []
  let total = 0
  while (itens.length < filtro.quantos) {
    const { data, error } = await criarClientePublico().rpc("vitrine_produtos", {
      p_secao: filtro.secao,
      p_termo: filtro.termo,
      p_so_disponiveis: filtro.soDisponiveis,
      p_aptidoes: filtro.aptidoes,
      p_ordem: filtro.ordem,
      p_limite: Math.min(POR_CONSULTA, filtro.quantos - itens.length),
      p_deslocamento: deslocamento + itens.length,
    })
    if (error) throw error
    const linhas = data ?? []
    if (linhas.length) total = Number(linhas[0].total)
    itens.push(
      ...linhas.map((p) => ({
        prefixo: p.prefixo,
        nome: p.nome,
        detalhe: p.detalhe,
        foto: p.foto,
        precoCentavos: p.preco_centavos,
        disponivel: p.disponivel,
        endereco: enderecoProduto(p.prefixo, p.nome),
      })),
    )
    if (linhas.length < POR_CONSULTA || deslocamento + itens.length >= total) break
  }
  return { itens, total }
}

// Todos os produtos do site, de 200 em 200 (mapa do site).
export async function todosOsProdutos(): Promise<ProdutoNaLista[]> {
  const todos: ProdutoNaLista[] = []
  for (let deslocamento = 0; ; deslocamento += 200) {
    const { itens, total } = await produtos(
      { soDisponiveis: false, aptidoes: [], ordem: "nome", quantos: 200 },
      deslocamento,
    )
    todos.push(...itens)
    if (itens.length === 0 || todos.length >= total) return todos
  }
}

export async function parecidos(termo: string): Promise<string[]> {
  await connection()
  const { data, error } = await criarClientePublico().rpc("vitrine_parecidos", { p_termo: termo })
  if (error) throw error
  return (data ?? []).map((p) => p.termo)
}

type JsonProduto = {
  nome: string
  descricao: string
  tipo_venda: "unidade" | "peso"
  aptidoes: Aptidao[]
  trilha: { prefixo: string; nome: string }[]
  fotos: string[]
  variacoes: {
    id: string
    nome: string
    atributos: Record<string, string>
    codigo_interno: string
    medidas: { comprimento_mm: number | null; largura_mm: number | null; altura_mm: number | null; capacidade_ml: number | null }
    disponivel: boolean
    formas: {
      id: string
      nome: string
      fator: number
      preco_centavos: number
      disponivel: boolean
      faixas: { quantidade_minima: number; preco_centavos: number }[]
    }[]
  }[]
  combina: { prefixo: string; nome: string; foto: string | null; preco_centavos: number; disponivel: boolean }[]
}

export const produto = cache(async (prefixo: string): Promise<ProdutoNoSite | null> => {
  await connection()
  const { data, error } = await criarClientePublico().rpc("vitrine_produto", { p_prefixo: prefixo })
  if (error) throw error
  if (!data) return null
  const p = data as unknown as JsonProduto
  return {
    prefixo,
    nome: p.nome,
    descricao: p.descricao,
    tipoVenda: p.tipo_venda,
    aptidoes: p.aptidoes,
    trilha: p.trilha.map((t) => ({ nome: t.nome, endereco: enderecoSecao(t.prefixo, t.nome) })),
    fotos: p.fotos,
    variacoes: p.variacoes.map((v) => ({
      id: v.id,
      nome: v.nome,
      atributos: v.atributos ?? {},
      codigoInterno: v.codigo_interno,
      medidas: {
        comprimentoMm: v.medidas.comprimento_mm,
        larguraMm: v.medidas.largura_mm,
        alturaMm: v.medidas.altura_mm,
        capacidadeMl: v.medidas.capacidade_ml,
      },
      disponivel: v.disponivel,
      formas: v.formas.map((f) => ({
        id: f.id,
        nome: f.nome,
        fator: f.fator,
        precoCentavos: f.preco_centavos,
        disponivel: f.disponivel,
        faixas: f.faixas.map((x) => ({ quantidadeMinima: x.quantidade_minima, precoCentavos: x.preco_centavos })),
      })),
    })),
    combina: p.combina.map((c) => ({
      prefixo: c.prefixo,
      nome: c.nome,
      detalhe: "",
      foto: c.foto,
      precoCentavos: c.preco_centavos,
      disponivel: c.disponivel,
      endereco: enderecoProduto(c.prefixo, c.nome),
    })),
  }
})

// As aptidões que aparecem nos filtros da seção, numa consulta só.
export async function aptidoesDaSecao(secaoId: string): Promise<Aptidao[]> {
  await connection()
  const { data, error } = await criarClientePublico().rpc("vitrine_aptidoes", { p_secao: secaoId })
  if (error) throw error
  return (data ?? []) as Aptidao[]
}

// A sacola cotada no banco (S2 a S4): preço pela faixa, dica da faixa seguinte e a situação da linha.
export type SituacaoLinha = "ok" | "fora" | "esgotado" | "sem_quantidade"

export type LinhaSacola = {
  formaId: string
  endereco: string | null
  nome: string | null
  detalhe: string | null
  foto: string | null
  quantidade: number
  precoUnitarioCentavos: number | null
  totalCentavos: number | null
  proximaQuantidade: number | null
  proximoPrecoCentavos: number | null
  situacao: SituacaoLinha
}

export async function cotarSacola(itens: { formaId: string; quantidade: number }[]): Promise<LinhaSacola[]> {
  if (!itens.length) return []
  const { data, error } = await criarClientePublico().rpc("vitrine_sacola", {
    p_itens: itens.map((i) => ({ forma_id: i.formaId, quantidade: i.quantidade })),
  })
  if (error) throw error
  return (data ?? []).map((l, i) => ({
    formaId: l.forma_id ?? itens[i]?.formaId ?? "",
    endereco: l.prefixo && l.nome ? enderecoProduto(l.prefixo, l.nome) : null,
    nome: l.nome,
    detalhe: l.detalhe,
    foto: l.foto,
    quantidade: Number(l.quantidade ?? itens[i]?.quantidade ?? 0),
    precoUnitarioCentavos: l.preco_unitario_centavos,
    totalCentavos: l.total_centavos,
    proximaQuantidade: l.proxima_quantidade === null ? null : Number(l.proxima_quantidade),
    proximoPrecoCentavos: l.proximo_preco_centavos,
    situacao: (l.situacao as SituacaoLinha) ?? "fora",
  }))
}
