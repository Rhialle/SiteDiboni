"use client"

import { Search } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useId, useRef, useState } from "react"

import { formatarMoeda } from "@/lib/formatacao"
import { partesComDestaque } from "@/lib/loja/destaque"
import { urlDaFoto } from "@/lib/loja/foto"
import type { ProdutoNaLista } from "@/lib/loja/vitrine"

type Sugestoes = { produtos: ProdutoNaLista[]; secao: { nome: string; endereco: string } | null; total: number }

// Busca do topo com sugestões ao digitar (V21): espera 200 ms, cancela a busca anterior,
// funciona com as setas, Enter e Esc.
export function BuscaComSugestoes() {
  const id = useId()
  const router = useRouter()
  const [termo, setTermo] = useState("")
  const [sugestoes, setSugestoes] = useState<Sugestoes | null>(null)
  const [aberta, setAberta] = useState(false)
  const [ativa, setAtiva] = useState(-1)
  const caixa = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const t = termo.trim()
    // Menos de 2 letras: nada a buscar (as sugestões antigas ficam escondidas por "mostrar").
    if (t.length < 2) return
    const controle = new AbortController()
    const espera = setTimeout(async () => {
      try {
        const resposta = await fetch(`/busca/sugestoes?q=${encodeURIComponent(t)}`, { signal: controle.signal })
        if (resposta.ok) {
          setSugestoes((await resposta.json()) as Sugestoes)
          setAtiva(-1)
        }
      } catch {
        // Busca cancelada por uma tecla nova, ou sem internet: só não mostra sugestões.
      }
    }, 200)
    return () => {
      clearTimeout(espera)
      controle.abort()
    }
  }, [termo])

  useEffect(() => {
    const fora = (e: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setAberta(false)
    }
    document.addEventListener("mousedown", fora)
    return () => document.removeEventListener("mousedown", fora)
  }, [])

  const t = termo.trim()
  const enderecos = [
    ...(sugestoes?.produtos.map((p) => p.endereco) ?? []),
    ...(sugestoes?.secao ? [sugestoes.secao.endereco] : []),
    `/busca?q=${encodeURIComponent(t)}`,
  ]
  const mostrar = aberta && t.length >= 2 && sugestoes !== null
  const listaId = `${id}-sugestoes`

  function teclas(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setAberta(false)
      return
    }
    if (!mostrar) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setAtiva((a) => (a + 1) % enderecos.length)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setAtiva((a) => (a <= 0 ? enderecos.length - 1 : a - 1))
    } else if (e.key === "Enter" && ativa >= 0) {
      e.preventDefault()
      setAberta(false)
      router.push(enderecos[ativa])
    }
  }

  return (
    <div ref={caixa} className="relative">
      <form action="/busca" role="search" className="flex h-12 items-center gap-3 rounded-full bg-white px-5 text-tinta" onSubmit={() => setAberta(false)}>
        <Search aria-hidden className="size-5 shrink-0 text-tinta-suave" />
        <label htmlFor={`${id}-campo`} className="sr-only">
          Buscar no site
        </label>
        <input
          id={`${id}-campo`}
          name="q"
          type="search"
          role="combobox"
          aria-expanded={mostrar}
          aria-controls={listaId}
          aria-autocomplete="list"
          aria-activedescendant={mostrar && ativa >= 0 ? `${listaId}-${ativa}` : undefined}
          autoComplete="off"
          value={termo}
          onChange={(e) => {
            setTermo(e.target.value)
            setAberta(true)
          }}
          onFocus={() => setAberta(true)}
          onKeyDown={teclas}
          placeholder="Buscar forminha, granulado, caixa, balão…"
          className="h-full w-full min-w-0 bg-transparent text-base outline-none placeholder:text-tinta-suave"
        />
      </form>
      {mostrar ? (
        <div className="absolute inset-x-0 top-[calc(100%+8px)] z-40 flex flex-col gap-1 rounded-3xl bg-white p-3 text-tinta shadow-[0_22px_40px_-14px_rgb(17_26_83/0.45)]">
          <ul id={listaId} role="listbox" aria-label="Sugestões" className="flex flex-col gap-1">
            {sugestoes.produtos.length ? (
              <li role="presentation" className="px-2 pt-1 text-sm font-semibold text-tinta-suave">
                Produtos
              </li>
            ) : null}
            {sugestoes.produtos.map((p, i) => (
              <li key={p.prefixo} id={`${listaId}-${i}`} role="option" aria-selected={ativa === i}>
                <Link
                  href={p.endereco}
                  onClick={() => setAberta(false)}
                  className={`flex items-center gap-3 rounded-2xl p-2 hover:bg-lilas ${ativa === i ? "bg-lilas" : ""}`}
                >
                  <span className={`grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl ${p.disponivel ? "bg-rosa-confeito" : "bg-nevoa"}`}>
                    {p.foto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={urlDaFoto(p.foto)} alt="" className={`size-10 object-contain ${p.disponivel ? "" : "opacity-45"}`} />
                    ) : null}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-semibold">
                      {partesComDestaque(p.nome, t).map((parte, k) =>
                        parte.destaque ? (
                          <mark key={k} className="bg-transparent font-extrabold text-magenta">
                            {parte.texto}
                          </mark>
                        ) : (
                          <span key={k}>{parte.texto}</span>
                        ),
                      )}
                    </span>
                    <span className="text-sm text-tinta-suave">{p.disponivel ? p.detalhe : `${p.detalhe} · Esgotado`}</span>
                  </span>
                  <span className={`font-semibold tabular-nums ${p.disponivel ? "" : "text-tinta-suave"}`}>{formatarMoeda(p.precoCentavos)}</span>
                </Link>
              </li>
            ))}
            {sugestoes.secao ? (
              <li id={`${listaId}-${sugestoes.produtos.length}`} role="option" aria-selected={ativa === sugestoes.produtos.length}>
                <Link
                  href={sugestoes.secao.endereco}
                  onClick={() => setAberta(false)}
                  className={`flex items-center gap-2 rounded-2xl p-2 text-sm hover:bg-lilas ${ativa === sugestoes.produtos.length ? "bg-lilas" : ""}`}
                >
                  Na seção <strong>{sugestoes.secao.nome}</strong>
                </Link>
              </li>
            ) : null}
            <li id={`${listaId}-${enderecos.length - 1}`} role="option" aria-selected={ativa === enderecos.length - 1}>
              <Link
                href={enderecos[enderecos.length - 1]}
                onClick={() => setAberta(false)}
                className={`flex items-center justify-between rounded-2xl bg-nevoa p-3 font-semibold text-magenta hover:bg-lilas ${
                  ativa === enderecos.length - 1 ? "bg-lilas" : ""
                }`}
              >
                {sugestoes.total
                  ? `Ver os ${sugestoes.total} resultados de “${t}”`
                  : `Buscar “${t}”`}
              </Link>
            </li>
          </ul>
          <p className="px-2 text-xs text-tinta-suave">Use ↑ ↓ para escolher e Enter para abrir. Esc fecha.</p>
        </div>
      ) : null}
    </div>
  )
}
