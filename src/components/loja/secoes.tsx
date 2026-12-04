import { CakeSlice, CupSoda, Package, PartyPopper, Sparkles, type LucideIcon } from "lucide-react"
import Link from "next/link"

import type { Secao } from "@/lib/loja/vitrine"

// Cor e desenho de cada seção pela ordem (V15): ficam no código, sem cadastro.
const ESTILOS: { fundo: string; icone: LucideIcon; cor: string }[] = [
  { fundo: "bg-rosa-confeito", icone: CakeSlice, cor: "text-magenta" },
  { fundo: "bg-lilas", icone: Package, cor: "text-uva" },
  { fundo: "bg-creme-sol", icone: PartyPopper, cor: "text-sol-base" },
  { fundo: "bg-ceu", icone: CupSoda, cor: "text-[#2f6fd6]" },
]

export function estiloDaSecao(indice: number) {
  return ESTILOS[indice % ESTILOS.length] ?? { fundo: "bg-lilas", icone: Sparkles, cor: "text-uva" }
}

export function CartoesDeSecao({ secoes }: { secoes: Secao[] }) {
  return (
    <ul aria-label="Seções da loja" className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-6 sm:overflow-visible sm:px-0">
      {secoes.map((s, i) => {
        const { fundo, icone: Icone, cor } = estiloDaSecao(i)
        return (
          <li key={s.id} className="w-56 shrink-0 snap-start sm:w-auto">
            <Link
              href={s.endereco}
              className="flex items-center gap-3 rounded-[28px] bg-white p-3.5 pr-4 shadow-[0_22px_40px_-14px_rgb(17_26_83/0.30)] transition-transform duration-300 ease-mola outline-none hover:-translate-y-1 focus-visible:ring-4 focus-visible:ring-magenta/30"
            >
              <span className={`grid size-14 shrink-0 place-items-center rounded-full ${fundo}`}>
                <Icone aria-hidden className={`size-7 ${cor}`} />
              </span>
              <span className="flex flex-col">
                <span className="text-lg leading-tight font-bold">{s.nome}</span>
                <span className="text-sm text-tinta-suave">
                  {s.produtos} {s.produtos === 1 ? "produto" : "produtos"}
                </span>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
