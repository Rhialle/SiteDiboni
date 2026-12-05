import type { Metadata } from "next"
import { Suspense } from "react"

import { CartaoProduto } from "@/components/loja/cartao-produto"
import { EscolhaDeOrdem, InterruptorDisponiveis } from "@/components/loja/filtros"
import { GradeProdutos } from "@/components/loja/grade-produtos"
import { SemResultado } from "@/components/loja/sem-resultado"
import { lerFiltro } from "@/lib/loja/filtro"
import { dadosDaLoja, parecidos, produtos, secoes } from "@/lib/loja/vitrine"

type Props = PageProps<"/busca">

function termoDe(parametros: Record<string, string | string[] | undefined>): string {
  const q = parametros.q
  return (Array.isArray(q) ? q[0] : q ?? "").trim().slice(0, 100)
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const termo = termoDe(await searchParams)
  return { title: termo ? `Busca: ${termo}` : "Busca", robots: { index: false, follow: true } }
}

export default function PaginaBusca({ searchParams }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<div className="h-80" />}>
        <Resultados searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function Resultados({ searchParams }: Pick<Props, "searchParams">) {
  const parametros = await searchParams
  const termo = termoDe(parametros)
  if (!termo) {
    return <h1 className="font-bagel text-4xl text-uva">O que você procura?</h1>
  }
  const filtro = lerFiltro(parametros, { termo })
  const lista = await produtos(filtro)

  if (lista.total === 0 && !filtro.soDisponiveis) {
    const [similares, todas, loja, maisPedidos] = await Promise.all([
      parecidos(termo),
      secoes(),
      dadosDaLoja(),
      produtos({ soDisponiveis: true, aptidoes: [], ordem: "mais_pedidos", quantos: 4 }),
    ])
    return (
      <>
        <SemResultado termo={termo} parecidos={similares} secoes={todas.filter((s) => s.paiId === null)} loja={loja} />
        {maisPedidos.itens.length ? (
          <section aria-labelledby="enquanto-isso" className="mt-6 flex flex-col gap-5">
            <h2 id="enquanto-isso" className="font-bagel text-3xl text-uva">
              Enquanto isso, os mais pedidos
            </h2>
            <ul aria-label="Os mais pedidos" className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-6">
              {maisPedidos.itens.map((p, i) => (
                <li key={p.prefixo}>
                  <CartaoProduto produto={p} indice={i} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </>
    )
  }

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Busca: “{termo}”</h1>
        <p className="text-tinta-suave">
          {lista.total} {lista.total === 1 ? "produto" : "produtos"}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-b border-borda-loja pb-5">
        <InterruptorDisponiveis caminho="/busca" filtro={filtro} />
        <span className="ml-auto" />
        <EscolhaDeOrdem caminho="/busca" filtro={filtro} />
      </div>
      <GradeProdutos itens={lista.itens} total={lista.total} caminho="/busca" filtro={filtro} rotulo="Resultados da busca" />
    </>
  )
}
