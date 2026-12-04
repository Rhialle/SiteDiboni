"use client"

import { SlidersHorizontal, X } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"

// No celular, filtros e ordem abrem numa gaveta que sobe de baixo, ao alcance do polegar.
export function GavetaFiltros({ ligados, total, children }: { ligados: number; total: number; children: ReactNode }) {
  const [aberta, setAberta] = useState(false)

  useEffect(() => {
    if (!aberta) return
    const fechar = (e: KeyboardEvent) => e.key === "Escape" && setAberta(false)
    window.addEventListener("keydown", fechar)
    return () => window.removeEventListener("keydown", fechar)
  }, [aberta])

  return (
    <>
      <button
        type="button"
        onClick={() => setAberta(true)}
        className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-uva px-4 font-semibold text-white"
      >
        <SlidersHorizontal aria-hidden className="size-4" />
        {ligados ? `Filtrar · ${ligados}` : "Filtrar"}
      </button>
      {aberta ? (
        <div className="fixed inset-0 z-50 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label="Filtrar">
          <button type="button" aria-label="Fechar os filtros" className="absolute inset-0 bg-tinta/45" onClick={() => setAberta(false)} />
          <div className="relative flex max-h-[85vh] flex-col gap-5 overflow-y-auto rounded-t-[32px] bg-white px-5 pt-3 pb-6">
            <span aria-hidden className="mx-auto h-1.5 w-11 rounded-full bg-borda-loja" />
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Filtrar</h2>
              <button type="button" onClick={() => setAberta(false)} aria-label="Fechar" className="grid size-11 place-items-center rounded-full bg-nevoa">
                <X aria-hidden className="size-5" />
              </button>
            </div>
            {children}
            <button
              type="button"
              onClick={() => setAberta(false)}
              className="min-h-12 rounded-full bg-sol px-6 font-semibold text-tinta shadow-[0_4px_0_var(--color-sol-base)]"
            >
              Ver {total} {total === 1 ? "produto" : "produtos"}
            </button>
          </div>
        </div>
      ) : null}
    </>
  )
}
