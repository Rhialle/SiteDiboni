// Sacola do site (S1 a S4): fica no navegador, sem conta. Aqui só a forma e a quantidade; preço e
// disponibilidade vêm sempre do banco (vitrine_sacola).

export type ItemSacola = { formaId: string; quantidade: number }

export const CHAVE_SACOLA = "diboni-sacola"
export const MAX_ITENS_SACOLA = 50
export const MAX_QUANTIDADE = 999

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function limitar(quantidade: number): number {
  return Math.min(Math.max(Math.trunc(quantidade), 1), MAX_QUANTIDADE)
}

export function lerSacola(texto: string | null): ItemSacola[] {
  if (!texto) return []
  let dados: unknown
  try {
    dados = JSON.parse(texto)
  } catch {
    return []
  }
  if (!Array.isArray(dados)) return []
  return dados
    .filter(
      (item): item is ItemSacola =>
        typeof item?.formaId === "string" &&
        UUID.test(item.formaId) &&
        Number.isInteger(item.quantidade) &&
        item.quantidade >= 1 &&
        item.quantidade <= MAX_QUANTIDADE,
    )
    .map(({ formaId, quantidade }) => ({ formaId, quantidade }))
    .slice(0, MAX_ITENS_SACOLA)
}

export function porNaSacola(itens: ItemSacola[], formaId: string, quantidade: number): ItemSacola[] {
  const existente = itens.find((i) => i.formaId === formaId)
  if (existente) return mudarQuantidade(itens, formaId, existente.quantidade + quantidade)
  if (itens.length >= MAX_ITENS_SACOLA) return itens
  return [...itens, { formaId, quantidade: limitar(quantidade) }]
}

export function mudarQuantidade(itens: ItemSacola[], formaId: string, quantidade: number): ItemSacola[] {
  return itens.map((i) => (i.formaId === formaId ? { ...i, quantidade: limitar(quantidade) } : i))
}

export function tirarDaSacola(itens: ItemSacola[], formaId: string): ItemSacola[] {
  return itens.filter((i) => i.formaId !== formaId)
}

export function contarItens(itens: ItemSacola[]): number {
  return itens.reduce((soma, i) => soma + i.quantidade, 0)
}
