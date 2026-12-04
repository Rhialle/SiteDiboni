"use client"

import { useState } from "react"

import { urlDaFoto } from "@/lib/loja/foto"

// Até 8 fotos: a escolhida grande e as miniaturas embaixo (V23).
export function Galeria({ fotos, nome }: { fotos: string[]; nome: string }) {
  const [atual, setAtual] = useState(0)
  if (!fotos.length) return <div className="aspect-square w-full rounded-[40px] bg-rosa-confeito" />
  return (
    <div className="flex flex-col gap-4">
      <div className="grid aspect-square w-full place-items-center overflow-hidden rounded-[40px] bg-rosa-confeito">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={urlDaFoto(fotos[atual])} alt={nome} className="h-4/5 w-4/5 object-contain" />
      </div>
      {fotos.length > 1 ? (
        <div className="grid grid-cols-4 gap-3">
          {fotos.map((foto, i) => (
            <button
              key={foto}
              type="button"
              aria-label={`Foto ${i + 1} de ${fotos.length}`}
              aria-pressed={i === atual}
              onClick={() => setAtual(i)}
              className={`grid aspect-square place-items-center overflow-hidden rounded-2xl bg-lilas ${i === atual ? "ring-[2.5px] ring-magenta" : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urlDaFoto(foto)} alt="" className="h-4/5 w-4/5 object-contain" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
