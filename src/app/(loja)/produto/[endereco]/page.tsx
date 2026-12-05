import { ChevronRight, Flame, Snowflake, Utensils, Microwave } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { CartaoProduto } from "@/components/loja/cartao-produto"
import { EscolhasProduto } from "@/components/loja/escolhas-produto"
import { NOMES_APTIDAO } from "@/components/loja/filtros"
import { Galeria } from "@/components/loja/galeria"
import { enderecoProduto, prefixoDoEndereco } from "@/lib/loja/endereco"
import { urlDaFoto } from "@/lib/loja/foto"
import { produto as lerProduto, type Aptidao, type ProdutoNoSite } from "@/lib/loja/vitrine"

type Props = PageProps<"/produto/[endereco]">

const ICONES: Record<Aptidao, typeof Flame> = { forno: Flame, freezer: Snowflake, microondas: Microwave, alimento: Utensils }

async function achar(endereco: string): Promise<ProdutoNoSite | null> {
  const prefixo = prefixoDoEndereco(endereco)
  return prefixo ? lerProduto(prefixo) : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await achar((await params).endereco)
  if (!p) return { title: "Produto não encontrado" }
  return {
    title: p.nome,
    description: p.descricao ? p.descricao.slice(0, 160) : undefined,
    openGraph: p.fotos[0] ? { images: [urlDaFoto(p.fotos[0])] } : undefined,
    // O endereço oficial, com o nome atual (A3).
    alternates: { canonical: enderecoProduto(p.prefixo, p.nome) },
  }
}

export default function PaginaProduto({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-[600px]" />}>
      <ConteudoProduto params={params} />
    </Suspense>
  )
}

// Dados que o Google entende (V26): o produto e a oferta mais barata, com a disponibilidade.
function dadosParaOGoogle(p: ProdutoNoSite) {
  const formas = p.variacoes.flatMap((v) => v.formas)
  const disponiveis = formas.filter((f) => f.disponivel)
  const oferta = [...(disponiveis.length ? disponiveis : formas)].sort((a, b) => a.precoCentavos - b.precoCentavos)[0]
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.nome,
    description: p.descricao || undefined,
    image: p.fotos.map(urlDaFoto),
    offers: oferta
      ? {
          "@type": "Offer",
          price: (oferta.precoCentavos / 100).toFixed(2),
          priceCurrency: "BRL",
          availability: disponiveis.length ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        }
      : undefined,
  }
}

async function ConteudoProduto({ params }: Pick<Props, "params">) {
  const p = await achar((await params).endereco)
  if (!p) notFound()

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-6 sm:px-6 sm:py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dadosParaOGoogle(p)).replace(/</g, "\\u003c") }} />
      <nav aria-label="Caminho" className="flex flex-wrap items-center gap-2 text-sm">
        <Link href="/" className="font-medium text-magenta hover:underline">
          Início
        </Link>
        {p.trilha.map((t) => (
          <span key={t.endereco} className="flex items-center gap-2">
            <ChevronRight aria-hidden className="size-3.5 text-tinta-suave" />
            <Link href={t.endereco} className="font-medium text-magenta hover:underline">
              {t.nome}
            </Link>
          </span>
        ))}
      </nav>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <Galeria fotos={p.fotos} nome={p.nome} />
        <div className="flex flex-col gap-5">
          <h1 className="font-bagel text-4xl leading-tight text-uva sm:text-5xl">{p.nome}</h1>
          {p.aptidoes.length ? (
            <ul aria-label="Para que serve" className="flex flex-wrap gap-2">
              {p.aptidoes.map((a) => {
                const Icone = ICONES[a]
                return (
                  <li key={a} className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium ${a === "forno" ? "bg-creme-sol" : "bg-lilas"}`}>
                    <Icone aria-hidden className={`size-4 ${a === "forno" ? "text-sol-base" : "text-uva"}`} />
                    {NOMES_APTIDAO[a]}
                  </li>
                )
              })}
            </ul>
          ) : null}
          <EscolhasProduto variacoes={p.variacoes} porPeso={p.tipoVenda === "peso"} />
        </div>
      </div>

      {p.descricao ? (
        <section aria-labelledby="sobre" className="flex flex-col gap-3 rounded-[32px] bg-nevoa p-6 sm:p-10">
          <h2 id="sobre" className="font-bagel text-3xl text-uva">
            Sobre o produto
          </h2>
          <p className="max-w-[65ch] text-lg whitespace-pre-line text-tinta-suave">{p.descricao}</p>
        </section>
      ) : null}

      {p.combina.length ? (
        <section aria-labelledby="combina" className="flex flex-col gap-6">
          <h2 id="combina" className="font-bagel text-3xl text-uva sm:text-4xl">
            Combina com
          </h2>
          <ul aria-label="Combina com" className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-6">
            {p.combina.map((c, i) => (
              <li key={c.prefixo}>
                <CartaoProduto produto={c} indice={i + 1} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
