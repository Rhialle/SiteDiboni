"use client"

import { Minus, Plus, ShoppingBag } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { MAX_QUANTIDADE, porNaSacola } from "@/lib/loja/sacola"

import { useSacola } from "./sacola-guardada"

export function CampoQuantidade({
  valor,
  aoMudar,
  rotulo = "Quantidade",
}: {
  valor: number
  aoMudar: (quantidade: number) => void
  rotulo?: string
}) {
  const [texto, setTexto] = useState(String(valor))
  const [ultimoValor, setUltimoValor] = useState(valor)
  if (valor !== ultimoValor) {
    setUltimoValor(valor)
    setTexto(String(valor))
  }
  const mudar = (n: number) => aoMudar(Math.min(Math.max(n, 1), MAX_QUANTIDADE))
  const botao =
    "grid size-11 place-items-center rounded-full text-uva outline-none hover:bg-lilas focus-visible:ring-4 focus-visible:ring-magenta/30 disabled:text-tinta-suave/40"
  return (
    <div role="group" aria-label={rotulo} className="flex items-center rounded-full border-[1.5px] border-borda-loja bg-white">
      <button type="button" className={botao} aria-label="Diminuir" disabled={valor <= 1} onClick={() => mudar(valor - 1)}>
        <Minus aria-hidden className="size-4" strokeWidth={3} />
      </button>
      <input
        aria-label={rotulo}
        inputMode="numeric"
        className="w-12 bg-transparent text-center text-lg font-bold tabular-nums outline-none"
        value={texto}
        onChange={(e) => {
          const limpo = e.target.value.replace(/\D/g, "").slice(0, 3)
          setTexto(limpo)
          if (limpo && Number(limpo) >= 1) mudar(Number(limpo))
        }}
        onBlur={() => setTexto(String(valor))}
      />
      <button type="button" className={botao} aria-label="Aumentar" disabled={valor >= MAX_QUANTIDADE} onClick={() => mudar(valor + 1)}>
        <Plus aria-hidden className="size-4" strokeWidth={3} />
      </button>
    </div>
  )
}

// Quantidade e "Pôr na sacola" (S1), só para a forma disponível.
export function PorNaSacola({ formaId }: { formaId: string }) {
  const [itens, gravar] = useSacola()
  const [quantidade, setQuantidade] = useState(1)
  const [posta, setPosta] = useState(false)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <CampoQuantidade
          valor={quantidade}
          aoMudar={(n) => {
            setQuantidade(n)
            setPosta(false)
          }}
        />
        <button
          type="button"
          onClick={() => {
            gravar(porNaSacola(itens, formaId, quantidade))
            setPosta(true)
          }}
          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-magenta px-6 text-lg font-bold text-white shadow-[0_4px_0_#6e1a63] outline-none transition-transform active:translate-y-0.5 focus-visible:ring-4 focus-visible:ring-magenta/40"
        >
          <ShoppingBag aria-hidden className="size-5" /> Pôr na sacola
        </button>
      </div>
      {posta ? (
        <p role="status" className="flex items-center gap-2 font-semibold text-tinta">
          Na sacola!
          <Link href="/sacola" className="text-magenta underline underline-offset-4">
            Ver a sacola
          </Link>
        </p>
      ) : null}
    </div>
  )
}
