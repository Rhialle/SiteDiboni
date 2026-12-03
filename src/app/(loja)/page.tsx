import { AtSign, CreditCard, MapPin, MousePointerClick, Phone, Store } from "lucide-react"
import { Suspense } from "react"

import { Baloes } from "@/components/loja/baloes"
import { CartaoProduto } from "@/components/loja/cartao-produto"
import { CartoesDeSecao } from "@/components/loja/secoes"
import { dadosDaLoja, produtos, secoes } from "@/lib/loja/vitrine"

// Página inicial da loja (V12–V14).
export default function Inicio() {
  return (
    <>
      <section className="bg-uva text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 pt-10 pb-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-14 lg:pb-24">
          <div className="flex flex-col gap-5">
            <h1 className="font-bagel text-[2.6rem] leading-[0.98] sm:text-7xl">
              Tudo para sua <span className="text-sol">festa</span> em um só lugar.
            </h1>
            <p className="max-w-[34ch] text-lg text-sobre-uva sm:text-xl">
              Escolha no site, pague com Pix ou cartão e retire tudo separado na loja Di Boni.
            </p>
          </div>
          <Suspense fallback={<div className="aspect-[6/5] w-full" />}>
            <BaloesDaVitrine />
          </Suspense>
        </div>
      </section>

      <div className="mx-auto -mt-12 w-full max-w-6xl px-4 sm:px-6">
        <Suspense fallback={<div className="h-24" />}>
          <Secoes />
        </Suspense>
      </div>

      <section aria-labelledby="mais-pedidos" className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <h2 id="mais-pedidos" className="font-bagel text-3xl text-uva sm:text-4xl">
          Os mais pedidos
        </h2>
        <p className="mt-1 text-tinta-suave">O que mais sai do balcão. O estoque é o mesmo da prateleira.</p>
        <Suspense fallback={<div className="h-64" />}>
          <MaisPedidos />
        </Suspense>
      </section>

      <ComoFunciona />

      <Suspense fallback={null}>
        <PasseNaLoja />
      </Suspense>
    </>
  )
}

async function BaloesDaVitrine() {
  const { itens } = await produtos({ soDisponiveis: true, aptidoes: [], ordem: "mais_pedidos", quantos: 3 })
  return itens.length ? <Baloes produtos={itens} /> : null
}

async function Secoes() {
  const raizes = (await secoes()).filter((s) => s.paiId === null)
  return <CartoesDeSecao secoes={raizes} />
}

async function MaisPedidos() {
  const { itens } = await produtos({ soDisponiveis: true, aptidoes: [], ordem: "mais_pedidos", quantos: 8 })
  if (!itens.length) return <p className="mt-6 text-tinta-suave">Os produtos aparecem aqui em breve.</p>
  return (
    <ul aria-label="Os mais pedidos" className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-6">
      {itens.map((p, i) => (
        <li key={p.prefixo}>
          <CartaoProduto produto={p} indice={i} />
        </li>
      ))}
    </ul>
  )
}

function ComoFunciona() {
  const passos = [
    { icone: MousePointerClick, titulo: "Escolha no site", texto: "Busque pelo nome ou entre por uma das seções. O site mostra só o que tem na loja." },
    { icone: CreditCard, titulo: "Pague com Pix ou cartão", texto: "O pagamento é feito no site, antes de você sair de casa." },
    { icone: Store, titulo: "Retire na loja", texto: "Avisamos por e-mail quando o pedido estiver separado. É só passar no balcão e dizer o número." },
  ]
  return (
    <section id="como-funciona" aria-labelledby="titulo-como-funciona" className="bg-lilas">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 id="titulo-como-funciona" className="font-bagel text-3xl text-uva sm:text-4xl">
          Como funciona a retirada
        </h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-3 sm:gap-6">
          {passos.map(({ icone: Icone, titulo, texto }, i) => (
            <li key={titulo} className="flex flex-col gap-3 rounded-[32px] bg-white p-6 sm:p-8">
              <span className="flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-full bg-sol font-bagel text-2xl text-tinta">{i + 1}</span>
                <Icone aria-hidden className="size-7 text-magenta" />
              </span>
              <span className="text-xl font-bold">{titulo}</span>
              <span className="text-tinta-suave">{texto}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

async function PasseNaLoja() {
  const loja = await dadosDaLoja()
  if (!loja.endereco) return null
  const linhas = [
    { icone: MapPin, texto: loja.endereco },
    ...(loja.horario ? [{ icone: Store, texto: loja.horario }] : []),
    ...(loja.contato ? [{ icone: Phone, texto: loja.contato }] : []),
    { icone: AtSign, texto: "@diboni_ no Instagram" },
  ]
  return (
    <section aria-labelledby="passe-na-loja" className="bg-uva-funda text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-col gap-2">
          <h2 id="passe-na-loja" className="font-bagel text-3xl sm:text-4xl">
            Passe na loja
          </h2>
          <p className="max-w-[40ch] text-lg text-sobre-uva">A retirada é no balcão da Di Boni, com o mesmo atendimento de sempre.</p>
        </div>
        <ul className="flex flex-col gap-3 text-lg">
          {linhas.map(({ icone: Icone, texto }) => (
            <li key={texto} className="flex items-center gap-3">
              <Icone aria-hidden className="size-5 shrink-0 text-sol" />
              {texto}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
