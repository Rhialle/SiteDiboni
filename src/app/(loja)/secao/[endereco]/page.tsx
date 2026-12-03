import { ChevronRight } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { EscolhaDeOrdem, FiltrosDeAptidao, InterruptorDisponiveis } from "@/components/loja/filtros"
import { GavetaFiltros } from "@/components/loja/gaveta-filtros"
import { GradeProdutos } from "@/components/loja/grade-produtos"
import { estiloDaSecao } from "@/components/loja/secoes"
import { prefixoDoEndereco } from "@/lib/loja/endereco"
import { APTIDOES, lerFiltro, type Aptidao } from "@/lib/loja/filtro"
import { produtos, secoes, type Secao } from "@/lib/loja/vitrine"

type Props = PageProps<"/secao/[endereco]">

async function acharSecao(endereco: string): Promise<{ secao: Secao; todas: Secao[] } | null> {
  const prefixo = prefixoDoEndereco(endereco)
  const todas = await secoes()
  const secao = todas.find((s) => s.prefixo === prefixo)
  return secao ? { secao, todas } : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const achada = await acharSecao((await params).endereco)
  if (!achada) return { title: "Seção não encontrada" }
  return { title: achada.secao.nome, description: achada.secao.descricao || undefined }
}

export default function PaginaSecao({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<div className="h-80 bg-rosa-confeito" />}>
      <ConteudoSecao params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function ConteudoSecao({ params, searchParams }: Props) {
  const [{ endereco }, parametros] = await Promise.all([params, searchParams])
  const achada = await acharSecao(endereco)
  if (!achada) notFound()
  const { secao, todas } = achada
  const caminho = secao.endereco
  const filtro = lerFiltro(parametros, { secao: secao.id })

  const mae = secao.paiId ? todas.find((s) => s.id === secao.paiId) : undefined
  const raiz = mae ?? secao
  const raizes = todas.filter((s) => s.paiId === null)
  const { fundo } = estiloDaSecao(Math.max(raizes.findIndex((s) => s.id === raiz.id), 0))
  const filhas = todas.filter((s) => s.paiId === raiz.id)

  // Só mostra as aptidões que algum produto da seção tem (V16).
  const [lista, ...contagens] = await Promise.all([
    produtos(filtro),
    ...APTIDOES.map((a) => produtos({ secao: secao.id, soDisponiveis: false, aptidoes: [a], ordem: "nome", quantos: 1 })),
  ])
  const aptidoes = APTIDOES.filter((_, i) => contagens[i].total > 0) as Aptidao[]
  const ligados = Number(filtro.soDisponiveis) + filtro.aptidoes.length

  return (
    <>
      <section className={fundo}>
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 sm:px-6 sm:py-10">
          <nav aria-label="Caminho" className="flex items-center gap-2 text-sm">
            <Link href="/" className="font-medium text-magenta hover:underline">
              Início
            </Link>
            <ChevronRight aria-hidden className="size-3.5 text-tinta-suave" />
            {mae ? (
              <>
                <Link href={mae.endereco} className="font-medium text-magenta hover:underline">
                  {mae.nome}
                </Link>
                <ChevronRight aria-hidden className="size-3.5 text-tinta-suave" />
              </>
            ) : null}
            <span aria-current="page">{secao.nome}</span>
          </nav>
          <h1 className="font-bagel text-5xl text-ameixa sm:text-7xl">{secao.nome}</h1>
          <p className="max-w-[60ch] text-lg text-tinta-suave">
            {secao.descricao ? `${secao.descricao} ` : ""}
            {secao.produtos} {secao.produtos === 1 ? "produto" : "produtos"}.
          </p>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
        {filhas.length ? (
          <nav aria-label="Subcategorias" className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            {[{ nome: `Tudo de ${raiz.nome.toLowerCase()}`, endereco: raiz.endereco, id: raiz.id }, ...filhas].map((s) => (
              <Link
                key={s.id}
                href={s.endereco}
                aria-current={s.id === secao.id ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center rounded-full border-[1.5px] px-4 font-semibold ${
                  s.id === secao.id ? "border-magenta bg-rosa-confeito" : "border-borda-loja bg-white hover:border-magenta/40"
                }`}
              >
                {s.nome}
              </Link>
            ))}
          </nav>
        ) : null}

        <div className="hidden flex-wrap items-center gap-3 border-b border-borda-loja pb-5 sm:flex">
          <InterruptorDisponiveis caminho={caminho} filtro={filtro} />
          {aptidoes.length ? <span aria-hidden className="h-7 w-px bg-borda-loja" /> : null}
          <FiltrosDeAptidao caminho={caminho} filtro={filtro} disponiveis={aptidoes} />
          <span className="ml-auto text-sm text-tinta-suave">{lista.total} produtos</span>
          <EscolhaDeOrdem caminho={caminho} filtro={filtro} />
        </div>
        <div className="flex gap-2 sm:hidden">
          <GavetaFiltros ligados={ligados} total={lista.total}>
            <InterruptorDisponiveis caminho={caminho} filtro={filtro} />
            {aptidoes.length ? (
              <div className="flex flex-col gap-2">
                <p className="text-sm text-tinta-suave">Para que vai usar</p>
                <div className="flex flex-wrap gap-2">
                  <FiltrosDeAptidao caminho={caminho} filtro={filtro} disponiveis={aptidoes} />
                </div>
              </div>
            ) : null}
            <div className="flex flex-col gap-2">
              <p className="text-sm text-tinta-suave">Ordem</p>
              <EscolhaDeOrdem caminho={caminho} filtro={filtro} emLista />
            </div>
          </GavetaFiltros>
        </div>

        <GradeProdutos itens={lista.itens} total={lista.total} caminho={caminho} filtro={filtro} rotulo={`Produtos de ${secao.nome}`} />
      </div>
    </>
  )
}
