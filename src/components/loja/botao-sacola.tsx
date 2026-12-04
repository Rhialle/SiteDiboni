"use client"

import { ShoppingBag } from "lucide-react"
import Link from "next/link"

import { contarItens } from "@/lib/loja/sacola"

import { useSacola } from "./sacola-guardada"

// A sacola no topo do site (S1), com o número de itens quando há algum.
export function BotaoSacola() {
  const [itens] = useSacola()
  const total = contarItens(itens)
  return (
    <Link
      href="/sacola"
      aria-label={total ? `Sacola, ${total} ${total === 1 ? "item" : "itens"}` : "Sacola"}
      className="relative flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-4 font-semibold text-white outline-none hover:bg-white/20 focus-visible:ring-4 focus-visible:ring-sol/60"
    >
      <ShoppingBag aria-hidden className="size-5" />
      <span className="hidden sm:inline">Sacola</span>
      {total ? (
        <span aria-hidden className="grid min-w-6 place-items-center rounded-full bg-sol px-1.5 text-sm font-bold text-tinta">
          {total > 99 ? "99+" : total}
        </span>
      ) : null}
    </Link>
  )
}
