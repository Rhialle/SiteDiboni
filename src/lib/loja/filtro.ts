// Filtros da lista da loja, lidos e escritos na URL (?q=…&so=1&apt=forno,alimento&ordem=menor_preco&mais=2):
// os filtros são links, então funcionam sem JavaScript e o endereço pode ser compartilhado.

export const APTIDOES = ["forno", "freezer", "microondas", "alimento"] as const
export type Aptidao = (typeof APTIDOES)[number]
export const ORDENS = ["mais_pedidos", "menor_preco", "maior_preco", "nome"] as const
export type Ordem = (typeof ORDENS)[number]
export const POR_BLOCO = 24
// 50 blocos de 24 = 1.200 produtos, acima do catálogo da loja (300 a 1.000).
export const MAX_BLOCOS = 50

export type FiltroVitrine = {
  secao?: string
  termo?: string
  soDisponiveis: boolean
  aptidoes: Aptidao[]
  ordem: Ordem
  quantos: number
}

type Parametros = Record<string, string | string[] | undefined>

export function lerFiltro(parametros: Parametros, base: { secao?: string; termo?: string }): FiltroVitrine {
  const um = (nome: string) => {
    const valor = parametros[nome]
    return Array.isArray(valor) ? valor[0] : valor
  }
  const aptidoes = (um("apt") ?? "")
    .split(",")
    .filter((a): a is Aptidao => (APTIDOES as readonly string[]).includes(a))
  const pedida = um("ordem") ?? ""
  const ordem: Ordem = (ORDENS as readonly string[]).includes(pedida) ? (pedida as Ordem) : "mais_pedidos"
  const blocos = Math.min(Math.max(Number.parseInt(um("mais") ?? "1", 10) || 1, 1), MAX_BLOCOS)
  return { ...base, soDisponiveis: um("so") === "1", aptidoes, ordem, quantos: POR_BLOCO * blocos }
}

// Endereço com uma mudança no filtro. Mudar filtro ou ordem volta ao primeiro bloco.
export function urlDoFiltro(caminho: string, filtro: FiltroVitrine, mudanca: Partial<FiltroVitrine>): string {
  const novo: FiltroVitrine = { ...filtro, ...("quantos" in mudanca ? {} : { quantos: POR_BLOCO }), ...mudanca }
  const p = new URLSearchParams()
  if (novo.termo) p.set("q", novo.termo)
  if (novo.soDisponiveis) p.set("so", "1")
  if (novo.aptidoes.length) p.set("apt", novo.aptidoes.join(","))
  if (novo.ordem !== "mais_pedidos") p.set("ordem", novo.ordem)
  const blocos = Math.ceil(novo.quantos / POR_BLOCO)
  if (blocos > 1) p.set("mais", String(blocos))
  const busca = p.toString().replace(/%2C/g, ",")
  return busca ? `${caminho}?${busca}` : caminho
}
