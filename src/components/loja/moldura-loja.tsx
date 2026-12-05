import { CreditCard, Mail, Store } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { MarcaDiBoni } from "@/components/marca/monograma"

import { BotaoSacola } from "./botao-sacola"

// Faixa de confiança, topo roxo com a busca e rodapé: em volta de todas as páginas da loja.
export function FaixaConfianca() {
  const itens = [
    { icone: CreditCard, texto: "Pague com Pix ou cartão" },
    { icone: Store, texto: "Retire separado na loja" },
    { icone: Mail, texto: "Avisamos por e-mail quando estiver pronto" },
  ]
  return (
    <div className="bg-uva-funda px-4 py-2 text-sobre-uva sm:px-24">
      <ul className="mx-auto flex max-w-6xl items-center justify-center gap-6 text-xs sm:text-sm">
        {itens.map(({ icone: Icone, texto }, i) => (
          <li key={texto} className={`items-center gap-2 ${i === 0 ? "flex" : "hidden sm:flex"}`}>
            <Icone aria-hidden className="size-4 text-sol" />
            {texto}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function FaixaDeTeste() {
  return (
    <p className="bg-sol px-4 py-1.5 text-center text-sm font-semibold text-tinta">
      Site de teste: os produtos e preços não são reais
    </p>
  )
}

export function TopoLoja({ busca }: { busca: ReactNode }) {
  return (
    <header className="bg-uva text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-4 sm:flex-nowrap sm:gap-8 sm:px-6 sm:py-5">
        <Link href="/" aria-label="Di Boni, página inicial" className="rounded-full outline-none focus-visible:ring-4 focus-visible:ring-sol/60">
          <MarcaDiBoni claro compacta />
        </Link>
        <div className="order-last w-full sm:order-none sm:flex-1">{busca}</div>
        <nav aria-label="Ajuda" className="ml-auto hidden items-center gap-6 text-sm font-semibold sm:flex">
          <Link href="/#como-funciona" className="hover:text-sol">
            Como funciona
          </Link>
        </nav>
        <div className="ml-auto sm:ml-0">
          <BotaoSacola />
        </div>
      </div>
    </header>
  )
}

export function RodapeLoja() {
  return (
    <footer className="mt-auto bg-uva text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <MarcaDiBoni claro compacta />
        <nav aria-label="Rodapé" className="flex flex-col gap-3 text-sm text-sobre-uva sm:flex-row sm:gap-8">
          <Link href="/#como-funciona" className="hover:text-white">
            Como funciona
          </Link>
          <Link href="/pedido" className="hover:text-white">
            Acompanhar pedido
          </Link>
          <Link href="/entrar" className="hover:text-white">
            Área da equipe
          </Link>
        </nav>
        <p className="font-semibold text-sol">Tudo para sua festa em um só lugar!</p>
      </div>
    </footer>
  )
}
