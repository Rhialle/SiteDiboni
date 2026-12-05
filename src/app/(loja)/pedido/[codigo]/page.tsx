import { Check, Clock, CreditCard, MapPin, PartyPopper, QrCode, RotateCcw, Store, X } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense, type ReactNode } from "react"

import { FaixaSituacao } from "@/components/loja/faixa-situacao"
import { formatarMoeda } from "@/lib/formatacao"
import { dadosDaLoja } from "@/lib/loja/vitrine"
import { MENSAGENS } from "@/lib/mensagens"
import { atualizarPedidoPeloCodigo, processarPagamento } from "@/lib/pagamento/processar"
import { criarClientePublico } from "@/lib/supabase/publico"

import { tentarDeNovo } from "./acoes"
import { ConferirSozinho, EsvaziarSacola } from "./conferir-sozinho"

export const metadata: Metadata = {
  title: "Seu pedido",
  // Nunca no Google: só tem sentido para quem está comprando (A2).
  robots: { index: false, follow: false },
}

type Props = PageProps<"/pedido/[codigo]">

type PedidoPublico = {
  numero: number
  primeiro_nome: string
  total_centavos: number
  forma_pagamento: "pix" | "cartao_credito" | null
  link_pix: string | null
  devolucao_pendente: boolean
  situacao: "pago" | "devolvido" | "esperando_pix" | "nao_pago" | "recusado" | "aguardando" | "pronto" | "atrasado" | "retirado" | "cancelado"
  motivo_cancelamento: string | null
  devolvido_centavos: number
  pago_em: string | null
  itens: { prefixo: string; nome: string; detalhe: string; quantidade: number; total_centavos: number; faltou?: boolean }[]
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default function PaginaPedido({ params, searchParams }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12">
      <Suspense fallback={<div className="h-96 rounded-[28px] bg-nevoa" />}>
        <ConteudoPedido params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function ConteudoPedido({ params, searchParams }: Props) {
  const [{ codigo }, parametros] = await Promise.all([params, searchParams])
  if (!UUID.test(codigo)) notFound()

  // S10: a volta do Mercado Pago traz o pagamento; a página pergunta por ele, para o pedido andar
  // mesmo se o aviso atrasar. Uma falha aqui não impede de mostrar o que o banco já sabe.
  const pagamentoId = typeof parametros.payment_id === "string" ? parametros.payment_id : null
  if (pagamentoId && /^\d{1,30}$/.test(pagamentoId)) {
    await processarPagamento(pagamentoId).catch((erro: unknown) =>
      console.error("Volta do Mercado Pago:", erro instanceof Error ? erro.message : erro),
    )
  }

  // P15, P17: abrir a página tenta de novo devoluções e e-mails pendentes.
  await atualizarPedidoPeloCodigo(codigo)

  const { data, error } = await criarClientePublico().rpc("pedido_publico", { p_codigo: codigo })
  if (error) throw error
  if (!data) notFound()
  const pedido = data as unknown as PedidoPublico
  const erro = parametros.erro === "desligado" ? MENSAGENS.pagamentoDesligado : parametros.erro === "falhou" ? MENSAGENS.pagamentoFalhou : null

  return (
    <>
      {erro ? (
        <p role="alert" className="rounded-2xl bg-creme-sol p-4 font-semibold text-tinta">
          {erro}
        </p>
      ) : null}
      {pedido.situacao === "pago" ? <Pago pedido={pedido} /> : null}
      {pedido.situacao === "esperando_pix" ? <EsperandoPix pedido={pedido} codigo={codigo} /> : null}
      {pedido.situacao === "recusado" ? <Recusado pedido={pedido} codigo={codigo} /> : null}
      {pedido.situacao === "aguardando" ? <Aguardando pedido={pedido} codigo={codigo} /> : null}
      {pedido.situacao === "nao_pago" ? <NaoPago pedido={pedido} /> : null}
      {pedido.situacao === "devolvido" ? <Devolvido pedido={pedido} /> : null}
      {pedido.situacao === "pronto" || pedido.situacao === "atrasado" ? <Pronto pedido={pedido} /> : null}
      {pedido.situacao === "retirado" ? <Retirado pedido={pedido} /> : null}
      {pedido.situacao === "cancelado" ? <Cancelado pedido={pedido} /> : null}
    </>
  )
}

function Cartao({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`flex flex-col gap-4 rounded-[28px] bg-white p-6 shadow-[0_10px_30px_-18px_rgb(17_26_83/0.35)] sm:p-8 ${className}`}>{children}</section>
}

function NumeroDoPedido({ numero }: { numero: number }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="text-sm font-semibold text-tinta-suave">Diga no balcão</span>
      <span className="inline-flex -rotate-3 items-center gap-2 rounded-l-[14px] rounded-r-[6px] bg-sol py-2 pr-5 pl-3 text-3xl font-extrabold text-tinta tabular-nums shadow-[0_3px_0_var(--color-sol-base)]">
        <span aria-hidden className="size-3 rounded-full bg-borda-loja" />
        Pedido nº {numero}
      </span>
    </div>
  )
}

function OQueComprou({ pedido }: { pedido: PedidoPublico }) {
  return (
    <Cartao>
      <h2 className="text-lg font-bold text-uva">O que você comprou</h2>
      <ul className="flex flex-col gap-2">
        {pedido.itens.map((item) => (
          <li key={`${item.prefixo}-${item.detalhe}`} className="flex justify-between gap-3">
            <span className="text-tinta">
              <span className={item.faltou ? "line-through" : ""}>
                {item.quantidade} × {item.nome}
              </span>
              <span className="block text-sm text-tinta-suave">{item.detalhe}</span>
              {item.faltou ? (
                <span className="block text-sm font-semibold text-coral">
                  Faltou · {formatarMoeda(item.total_centavos)} {pedido.devolucao_pendente ? "a devolver" : "devolvidos"}
                </span>
              ) : null}
            </span>
            <span className={`font-semibold tabular-nums ${item.faltou ? "text-tinta-suave line-through" : ""}`}>{formatarMoeda(item.total_centavos)}</span>
          </li>
        ))}
      </ul>
      <p className="flex items-baseline justify-between border-t border-borda-loja pt-3">
        <span className="text-tinta-suave">Total</span>
        <strong className="text-2xl tabular-nums text-tinta">{formatarMoeda(pedido.total_centavos)}</strong>
      </p>
    </Cartao>
  )
}

function BotoesDePagar({ codigo, total }: { codigo: string; total: number }) {
  const comCartao = tentarDeNovo.bind(null, codigo, "cartao")
  const comPix = tentarDeNovo.bind(null, codigo, "pix")
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <form action={comCartao}>
        <button type="submit" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-sol px-6 text-lg font-bold text-tinta shadow-[0_4px_0_var(--color-sol-base)]">
          <CreditCard aria-hidden className="size-5" /> Tentar de novo com cartão
        </button>
      </form>
      <form action={comPix}>
        <button type="submit" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-borda-loja bg-white px-6 text-lg font-bold text-tinta">
          <QrCode aria-hidden className="size-5" /> Pagar com Pix
        </button>
      </form>
      <span className="sr-only">Total {formatarMoeda(total)}</span>
    </div>
  )
}

async function ParaRetirar() {
  const loja = await dadosDaLoja()
  return (
    <Cartao className="bg-lilas">
      <h2 className="text-lg font-bold text-uva">Para retirar</h2>
      <p className="flex items-start gap-3">
        <Store aria-hidden className="mt-0.5 size-5 shrink-0 text-magenta" /> No balcão da loja. Retire em até 7 dias depois do aviso de pronto.
      </p>
      {loja.endereco ? (
        <p className="flex items-start gap-3">
          <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-magenta" /> {loja.endereco}
        </p>
      ) : null}
      {loja.horario ? (
        <p className="flex items-start gap-3">
          <Clock aria-hidden className="mt-0.5 size-5 shrink-0 text-magenta" /> {loja.horario}
        </p>
      ) : null}
    </Cartao>
  )
}

function Pago({ pedido }: { pedido: PedidoPublico }) {
  return (
    <>
      <EsvaziarSacola />
      <Cartao className="items-start bg-[linear-gradient(135deg,#fff4d6,#fde3f1)]">
        <span className="grid size-14 place-items-center rounded-full bg-menta text-tinta">
          <PartyPopper aria-hidden className="size-7" />
        </span>
        <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Pedido pago!</h1>
        <p className="text-lg text-tinta">
          Obrigado, {pedido.primeiro_nome}! Mandamos a confirmação para o seu e-mail. Agora é com a gente: avisamos quando estiver pronto
          para retirar.
        </p>
        <div className="w-full max-w-md">
          <FaixaSituacao situacao="pago" />
        </div>
        <NumeroDoPedido numero={pedido.numero} />
        <p className="flex items-center gap-2 font-semibold text-tinta">
          <Check aria-hidden className="size-5 text-menta" strokeWidth={3} />
          {pedido.forma_pagamento === "cartao_credito" ? "Pago com cartão" : pedido.forma_pagamento === "pix" ? "Pago com Pix" : "Pago pelo Mercado Pago"}
        </p>
      </Cartao>
      <div className="grid gap-6 md:grid-cols-2">
        <OQueComprou pedido={pedido} />
        <Suspense fallback={<div className="h-48 rounded-[28px] bg-lilas" />}>
          <ParaRetirar />
        </Suspense>
      </div>
      <Link href="/" className="flex min-h-12 w-fit items-center rounded-full bg-magenta px-6 text-lg font-bold text-white">
        Continuar comprando
      </Link>
    </>
  )
}

function EsperandoPix({ pedido, codigo }: { pedido: PedidoPublico; codigo: string }) {
  const comCartao = tentarDeNovo.bind(null, codigo, "cartao")
  return (
    <>
      <ConferirSozinho />
      <Cartao className="items-start">
        <span className="grid size-14 place-items-center rounded-full bg-ceu text-uva">
          <QrCode aria-hidden className="size-7" />
        </span>
        <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Esperando o seu Pix</h1>
        <p className="text-lg text-tinta">
          Ainda não recebemos a confirmação do Mercado Pago. Se você já pagou, pode fechar esta página: avisamos por e-mail assim que o Pix cair.
        </p>
        <p role="status" className="flex items-center gap-2 text-tinta-suave">
          <RotateCcw aria-hidden className="size-4 animate-spin [animation-duration:3s]" /> Conferindo o pagamento… A página atualiza sozinha.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          {pedido.link_pix ? (
            <a href={pedido.link_pix} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-sol px-6 text-lg font-bold text-tinta shadow-[0_4px_0_var(--color-sol-base)]">
              <QrCode aria-hidden className="size-5" /> Abrir o Pix de novo
            </a>
          ) : null}
          <form action={comCartao}>
            <button type="submit" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-borda-loja bg-white px-6 text-lg font-bold text-tinta">
              <CreditCard aria-hidden className="size-5" /> Pagar com cartão
            </button>
          </form>
        </div>
        <p className="text-sm text-tinta-suave">Se o Pix não for pago, o pedido não vale e nada é cobrado.</p>
      </Cartao>
      <OQueComprou pedido={pedido} />
    </>
  )
}

function Recusado({ pedido, codigo }: { pedido: PedidoPublico; codigo: string }) {
  return (
    <>
      <Cartao className="items-start">
        <span className="grid size-14 place-items-center rounded-full bg-rosa-confeito text-coral">
          <X aria-hidden className="size-7" strokeWidth={3} />
        </span>
        <h1 className="font-bagel text-4xl text-uva sm:text-5xl">O pagamento não foi aprovado</h1>
        <p className="text-lg text-tinta">O Mercado Pago não aprovou o pagamento. Nada foi cobrado, e você pode tentar de novo agora.</p>
        <div className="rounded-2xl bg-nevoa p-4">
          <h2 className="font-bold text-tinta">O que costuma resolver</h2>
          <ul className="mt-2 list-disc pl-5 text-tinta-suave">
            <li>Conferir o número, a validade e o código do cartão.</li>
            <li>Ver se o cartão tem limite para {formatarMoeda(pedido.total_centavos)}.</li>
            <li>Pagar com Pix: é aprovado na hora.</li>
          </ul>
        </div>
        <BotoesDePagar codigo={codigo} total={pedido.total_centavos} />
      </Cartao>
      <OQueComprou pedido={pedido} />
    </>
  )
}

function Aguardando({ pedido, codigo }: { pedido: PedidoPublico; codigo: string }) {
  return (
    <>
      <ConferirSozinho />
      <Cartao className="items-start">
        <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Pedido nº {pedido.numero}</h1>
        <p className="text-lg text-tinta">Ainda não recebemos o pagamento.</p>
        <BotoesDePagar codigo={codigo} total={pedido.total_centavos} />
      </Cartao>
      <OQueComprou pedido={pedido} />
    </>
  )
}

function NaoPago({ pedido }: { pedido: PedidoPublico }) {
  return (
    <Cartao className="items-start">
      <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Pedido nº {pedido.numero}</h1>
      <p className="text-lg text-tinta">Este pedido venceu: passaram 30 minutos sem pagamento. Nada foi cobrado.</p>
      <Link href="/sacola" className="flex min-h-12 items-center rounded-full bg-sol px-6 text-lg font-bold text-tinta shadow-[0_4px_0_var(--color-sol-base)]">
        Montar a sacola de novo
      </Link>
    </Cartao>
  )
}

function Devolvido({ pedido }: { pedido: PedidoPublico }) {
  return (
    <Cartao className="items-start">
      <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Não deu para separar</h1>
      <p className="text-lg text-tinta">
        {pedido.pago_em
          ? `Os produtos do pedido nº ${pedido.numero} acabaram na loja e não deu para separar nenhum.`
          : `O produto acabou na loja antes da confirmação do pagamento do pedido nº ${pedido.numero}.`}{" "}
        {pedido.devolucao_pendente
          ? `Estamos devolvendo o valor inteiro (${formatarMoeda(pedido.total_centavos)}) pelo Mercado Pago. Isso pode levar alguns minutos.`
          : `Devolvemos o valor inteiro (${formatarMoeda(pedido.total_centavos)}) pelo Mercado Pago.`}
      </p>
      <Link href="/" className="flex min-h-12 items-center rounded-full bg-magenta px-6 text-lg font-bold text-white">
        Voltar para a loja
      </Link>
    </Cartao>
  )
}

function Pronto({ pedido }: { pedido: PedidoPublico }) {
  return (
    <>
      <Cartao className="items-start bg-[linear-gradient(135deg,#e0f7ec,#fff4d6)]">
        <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Pronto para retirar!</h1>
        <p className="text-lg text-tinta">
          {pedido.primeiro_nome}, separamos o seu pedido. No balcão, diga o número do pedido e o nome de quem vai retirar.
        </p>
        <NumeroDoPedido numero={pedido.numero} />
        <div className="w-full max-w-md">
          <FaixaSituacao situacao="pronto" />
        </div>
      </Cartao>
      <div className="grid gap-6 md:grid-cols-2">
        <OQueComprou pedido={pedido} />
        <Suspense fallback={<div className="h-48 rounded-[28px] bg-lilas" />}>
          <ParaRetirar />
        </Suspense>
      </div>
    </>
  )
}

function Retirado({ pedido }: { pedido: PedidoPublico }) {
  return (
    <>
      <Cartao className="items-start">
        <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Pedido retirado</h1>
        <p className="text-lg text-tinta">Obrigado por comprar na Di Boni! O pedido nº {pedido.numero} foi retirado no balcão.</p>
        <div className="w-full max-w-md">
          <FaixaSituacao situacao="retirado" />
        </div>
        <Link href="/" className="flex min-h-12 items-center rounded-full bg-magenta px-6 text-lg font-bold text-white">
          Continuar comprando
        </Link>
      </Cartao>
      <OQueComprou pedido={pedido} />
    </>
  )
}

function Cancelado({ pedido }: { pedido: PedidoPublico }) {
  return (
    <Cartao className="items-start">
      <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Pedido cancelado</h1>
      <p className="text-lg text-tinta">
        O pedido nº {pedido.numero} foi cancelado{pedido.motivo_cancelamento ? `: ${pedido.motivo_cancelamento}` : "."}
      </p>
      <p className="text-lg text-tinta">
        {pedido.devolucao_pendente
          ? "Estamos devolvendo o valor pelo Mercado Pago. Isso pode levar alguns minutos."
          : `Devolvemos ${formatarMoeda(pedido.devolvido_centavos || pedido.total_centavos)} pelo Mercado Pago.`}
      </p>
      <Link href="/" className="flex min-h-12 items-center rounded-full bg-magenta px-6 text-lg font-bold text-white">
        Voltar para a loja
      </Link>
    </Cartao>
  )
}
