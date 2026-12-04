"use client"

import { useSyncExternalStore } from "react"

import { CHAVE_SACOLA, lerSacola, type ItemSacola } from "@/lib/loja/sacola"

// A sacola no localStorage do navegador (S2), compartilhada entre os componentes da página e entre
// as abas (evento "storage"). No servidor e antes de carregar, a sacola é vazia.

const ouvintes = new Set<() => void>()
const VAZIA: ItemSacola[] = []
let ultimoTexto: string | null | undefined
let ultimosItens: ItemSacola[] = VAZIA

function lerTexto(): string | null {
  try {
    return window.localStorage.getItem(CHAVE_SACOLA)
  } catch {
    return null
  }
}

function ler(): ItemSacola[] {
  const texto = lerTexto()
  if (texto !== ultimoTexto) {
    ultimoTexto = texto
    ultimosItens = lerSacola(texto)
  }
  return ultimosItens
}

function assinar(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte)
  const aoMudarEmOutraAba = (evento: StorageEvent) => {
    if (evento.key === CHAVE_SACOLA || evento.key === null) ouvinte()
  }
  window.addEventListener("storage", aoMudarEmOutraAba)
  return () => {
    ouvintes.delete(ouvinte)
    window.removeEventListener("storage", aoMudarEmOutraAba)
  }
}

function avisar() {
  ouvintes.forEach((ouvinte) => ouvinte())
}

export function gravarSacola(itens: ItemSacola[]): void {
  try {
    window.localStorage.setItem(CHAVE_SACOLA, JSON.stringify(itens))
  } catch {
    // Sem localStorage (navegação privada antiga): a sacola só não fica guardada.
  }
  avisar()
}

export function esvaziarSacola(): void {
  try {
    window.localStorage.removeItem(CHAVE_SACOLA)
  } catch {
    // idem
  }
  avisar()
}

// [itens, gravar, carregada]: "carregada" é falso no servidor e na primeira pintura.
export function useSacola(): [ItemSacola[], (itens: ItemSacola[]) => void, boolean] {
  const itens = useSyncExternalStore(assinar, ler, () => VAZIA)
  const carregada = useSyncExternalStore(
    assinar,
    () => true,
    () => false,
  )
  return [itens, gravarSacola, carregada]
}
