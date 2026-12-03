import { ArrowDownUp, Check, ChevronDown } from "lucide-react"
import Link from "next/link"

import { ORDENS, urlDoFiltro, type Aptidao, type FiltroVitrine, type Ordem } from "@/lib/loja/filtro"

export const NOMES_APTIDAO: Record<Aptidao, string> = {
  forno: "Vai ao forno",
  freezer: "Vai ao freezer",
  microondas: "Vai ao micro-ondas",
  alimento: "Para alimentos",
}

export const NOMES_ORDEM: Record<Ordem, string> = {
  mais_pedidos: "Mais pedidos",
  menor_preco: "Menor preço",
  maior_preco: "Maior preço",
  nome: "De A a Z",
}

// Os filtros são links: cada um leva ao mesmo endereço com o filtro mudado.
export function InterruptorDisponiveis({ caminho, filtro }: { caminho: string; filtro: FiltroVitrine }) {
  const ligado = filtro.soDisponiveis
  return (
    <Link
      href={urlDoFiltro(caminho, filtro, { soDisponiveis: !ligado })}
      role="switch"
      aria-checked={ligado}
      scroll={false}
      className="flex min-h-11 items-center gap-3 rounded-full font-semibold outline-none focus-visible:ring-4 focus-visible:ring-magenta/30"
    >
      <span aria-hidden className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${ligado ? "bg-menta" : "bg-borda-loja"}`}>
        <span className={`absolute top-[3px] size-[22px] rounded-full bg-white shadow transition-[left] ${ligado ? "left-[23px]" : "left-[3px]"}`} />
      </span>
      Só o que tem na loja
    </Link>
  )
}

export function FiltrosDeAptidao({ caminho, filtro, disponiveis }: { caminho: string; filtro: FiltroVitrine; disponiveis: Aptidao[] }) {
  return (
    <>
      {disponiveis.map((aptidao) => {
        const marcada = filtro.aptidoes.includes(aptidao)
        const aptidoes = marcada ? filtro.aptidoes.filter((a) => a !== aptidao) : [...filtro.aptidoes, aptidao]
        return (
          <Link
            key={aptidao}
            href={urlDoFiltro(caminho, filtro, { aptidoes })}
            role="checkbox"
            aria-checked={marcada}
            scroll={false}
            className={`flex min-h-11 items-center gap-2 rounded-full border-[1.5px] px-4 font-semibold outline-none focus-visible:ring-4 focus-visible:ring-magenta/30 ${
              marcada ? "border-magenta bg-rosa-confeito" : "border-borda-loja bg-white hover:border-magenta/40"
            }`}
          >
            {NOMES_APTIDAO[aptidao]}
            {marcada ? <Check aria-hidden className="size-4 text-magenta" strokeWidth={3} /> : null}
          </Link>
        )
      })}
    </>
  )
}

export function EscolhaDeOrdem({ caminho, filtro, emLista = false }: { caminho: string; filtro: FiltroVitrine; emLista?: boolean }) {
  const opcoes = ORDENS.map((ordem) => (
    <Link
      key={ordem}
      href={urlDoFiltro(caminho, filtro, { ordem })}
      aria-current={filtro.ordem === ordem ? "true" : undefined}
      scroll={false}
      className={`flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold outline-none focus-visible:ring-4 focus-visible:ring-magenta/30 ${
        filtro.ordem === ordem ? "bg-rosa-confeito text-tinta" : "hover:bg-nevoa"
      }`}
    >
      {NOMES_ORDEM[ordem]}
      {filtro.ordem === ordem ? <Check aria-hidden className="size-4 text-magenta" strokeWidth={3} /> : null}
    </Link>
  ))
  if (emLista) return <div className="flex flex-wrap gap-2">{opcoes}</div>
  return (
    <details className="group relative">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full border-[1.5px] border-borda-loja bg-white px-4 font-semibold">
        <ArrowDownUp aria-hidden className="size-4 text-uva" />
        Ordem: {NOMES_ORDEM[filtro.ordem].toLowerCase()}
        <ChevronDown aria-hidden className="size-4 text-tinta-suave transition-transform group-open:rotate-180" />
      </summary>
      <div className="absolute right-0 z-20 mt-2 flex w-56 flex-col gap-1 rounded-3xl bg-white p-2 shadow-[0_22px_40px_-14px_rgb(17_26_83/0.30)]">
        {opcoes}
      </div>
    </details>
  )
}
