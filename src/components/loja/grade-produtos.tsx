import Link from "next/link"

import { MAX_BLOCOS, POR_BLOCO, urlDoFiltro, type FiltroVitrine } from "@/lib/loja/filtro"
import type { ProdutoNaLista } from "@/lib/loja/vitrine"

import { CartaoProduto } from "./cartao-produto"

// A grade da seção e da busca, com "Mostrar mais" em blocos (V18).
export function GradeProdutos({
  itens,
  total,
  caminho,
  filtro,
  rotulo,
}: {
  itens: ProdutoNaLista[]
  total: number
  caminho: string
  filtro: FiltroVitrine
  rotulo: string
}) {
  if (!itens.length) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-[28px] bg-nevoa p-6">
        <p className="text-lg font-semibold">Nenhum produto com esses filtros.</p>
        <Link
          href={urlDoFiltro(caminho, filtro, { soDisponiveis: false, aptidoes: [] })}
          className="font-semibold text-magenta underline-offset-4 hover:underline"
        >
          Tirar os filtros
        </Link>
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center gap-10">
      <ul aria-label={rotulo} className="grid w-full grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
        {itens.map((p, i) => (
          <li key={p.prefixo}>
            <CartaoProduto produto={p} indice={i} />
          </li>
        ))}
      </ul>
      {total > POR_BLOCO || itens.length < total ? (
        <div className="flex flex-col items-center gap-3">
          <p className="text-sm text-tinta-suave">
            Mostrando {itens.length} de {total} produtos
          </p>
          <span aria-hidden className="h-1.5 w-60 overflow-hidden rounded-full bg-lilas">
            <span className="block h-full rounded-full bg-magenta" style={{ width: `${(itens.length / total) * 100}%` }} />
          </span>
          {itens.length < total && filtro.quantos < POR_BLOCO * MAX_BLOCOS ? (
            <Link
              href={urlDoFiltro(caminho, filtro, { quantos: filtro.quantos + POR_BLOCO })}
              scroll={false}
              className="flex min-h-12 items-center rounded-full border-2 border-magenta px-8 font-semibold text-magenta hover:bg-rosa-confeito"
            >
              Mostrar mais produtos
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
