import { LayoutGrid, Phone, PenLine, Search, Type } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import type { DadosDaLoja, Secao } from "@/lib/loja/vitrine"

// Busca sem resultado: nunca um beco sem saída (V22).
export function SemResultado({
  termo,
  parecidos,
  secoes,
  loja,
}: {
  termo: string
  parecidos: string[]
  secoes: Secao[]
  loja: DadosDaLoja
}) {
  const palavras = termo.split(/\s+/).filter(Boolean)
  // A primeira palavra de verdade (3 letras ou mais), quase sempre o nome do produto: "vela número 7" → "vela".
  const umaPalavra = palavras.length > 1 ? (palavras.find((p) => /\p{L}{3,}/u.test(p)) ?? null) : null
  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-3">
        <span className="grid size-20 place-items-center rounded-full bg-lilas">
          <Search aria-hidden className="size-9 text-uva" />
        </span>
        <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Não achamos “{termo}”</h1>
        <p className="text-lg text-tinta-suave">Mas dá para achar de outro jeito:</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {umaPalavra ? (
          <Dica icone={<Type aria-hidden className="size-5 text-magenta" />} titulo="Use uma palavra só" texto={`Em vez de “${termo}”, tente:`}>
            <Atalho href={`/busca?q=${encodeURIComponent(umaPalavra)}`}>{umaPalavra}</Atalho>
          </Dica>
        ) : null}
        {parecidos.length ? (
          <Dica icone={<PenLine aria-hidden className="size-5 text-magenta" />} titulo="Confira a escrita" texto="Parecidos com o que você digitou:">
            {parecidos.map((p) => (
              <Atalho key={p} href={`/busca?q=${encodeURIComponent(p)}`}>
                {p}
              </Atalho>
            ))}
          </Dica>
        ) : null}
        <Dica icone={<LayoutGrid aria-hidden className="size-5 text-magenta" />} titulo="Procure pela seção" texto="As seções da loja:">
          {secoes.map((s) => (
            <Atalho key={s.id} href={s.endereco}>
              {s.nome}
            </Atalho>
          ))}
        </Dica>
      </div>
      {loja.contato ? (
        <div className="flex items-center gap-4 rounded-3xl bg-creme-sol p-5">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white">
            <Phone aria-hidden className="size-5 text-sol-base" />
          </span>
          <p>
            <strong className="block">Procurando algo que não está aqui?</strong>
            <span className="text-tinta-suave">Fale com a loja: {loja.contato}. A gente diz se tem ou se dá para encomendar.</span>
          </p>
        </div>
      ) : null}
    </div>
  )
}

function Dica({ icone, titulo, texto, children }: { icone: ReactNode; titulo: string; texto: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-nevoa p-5">
      <span className="flex items-center gap-2 font-semibold">
        {icone}
        {titulo}
      </span>
      <span className="text-sm text-tinta-suave">{texto}</span>
      <span className="flex flex-wrap gap-2">{children}</span>
    </div>
  )
}

function Atalho({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="flex min-h-10 items-center rounded-full border-[1.5px] border-borda-loja bg-white px-4 font-semibold text-uva hover:border-magenta/40">
      {children}
    </Link>
  )
}
