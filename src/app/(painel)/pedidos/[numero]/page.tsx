import { ChevronRight, Clock, Mail, User, Wallet } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense, type ReactNode } from "react"

import { MolduraDeFicha } from "@/components/painel/moldura"
import { SeloPedido } from "@/components/painel/selo-pedido"
import { exigirUsuario } from "@/lib/auth/sessao"
import { emailLigado } from "@/lib/email/resend"
import { formatarDataHora, formatarMoeda } from "@/lib/formatacao"
import { atualizarPedido } from "@/lib/pagamento/processar"
import { criarClienteServidor } from "@/lib/supabase/servidor"

import { CancelarEDevolver, Entregar, ItensParaSeparar, type ItemDoPedido } from "./pedido-no-painel"

type PedidoNoPainel = {
  id: number
  numero: number
  codigo: string
  situacao: string
  atrasado: boolean
  total_centavos: number
  forma_pagamento: "pix" | "cartao_credito" | null
  pago_em: string | null
  pronto_em: string | null
  retirado_em: string | null
  motivo_cancelamento: string | null
  cliente: { nome: string; email: string; celular: string }
  itens: ItemDoPedido[]
  historico: { quando: string; quem: string | null; texto: string }[]
  devolucao_pendente: boolean
  devolvido_centavos: number
  email_pendente: boolean
}

export default function PaginaPedido({ params }: PageProps<"/pedidos/[numero]">) {
  return (
    <Suspense fallback={<MolduraDeFicha />}>
      <Pedido params={params} />
    </Suspense>
  )
}

function celular(numero: string): string {
  return numero.length === 11 ? `(${numero.slice(0, 2)}) ${numero.slice(2, 7)}-${numero.slice(7)}` : `(${numero.slice(0, 2)}) ${numero.slice(2, 6)}-${numero.slice(6)}`
}

function Cartao({ titulo, icone, children }: { titulo: string; icone: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={titulo} className="vidro flex flex-col gap-1.5 rounded-[28px] p-5">
      <h2 className="mb-1 flex items-center gap-2 font-bold">
        {icone}
        {titulo}
      </h2>
      {children}
    </section>
  )
}

async function ler(numero: number): Promise<PedidoNoPainel | null> {
  const supabase = await criarClienteServidor()
  const { data, error } = await supabase.rpc("pedido_do_painel", { p_numero: numero })
  if (error) throw error
  return (data as unknown as PedidoNoPainel) ?? null
}

async function Pedido({ params }: Pick<PageProps<"/pedidos/[numero]">, "params">) {
  const { numero: texto } = await params
  const numero = Number(texto)
  if (!Number.isSafeInteger(numero) || numero <= 0) notFound()
  const [usuario, primeiro] = await Promise.all([exigirUsuario(), ler(numero)])
  if (!primeiro) notFound()
  // P15, P17: abrir o pedido tenta de novo devoluções e e-mails que ficaram pendentes.
  let pedido = primeiro
  if (primeiro.devolucao_pendente || primeiro.email_pendente) {
    await atualizarPedido(primeiro.id, primeiro.codigo)
    pedido = (await ler(numero)) ?? primeiro
  }
  const administrador = usuario.papel === "administrador"
  const ref = { id: pedido.id, numero: pedido.numero, codigo: pedido.codigo }
  const aDevolver = pedido.total_centavos - pedido.itens.filter((i) => i.faltou).reduce((s, i) => s + i.total_centavos, 0)

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Caminho" className="flex items-center gap-1.5 text-sm">
        <Link href="/pedidos" className="font-semibold text-magenta hover:underline">
          Pedidos
        </Link>
        <ChevronRight aria-hidden className="size-3.5 text-muted-foreground" />
        <span aria-current="page">Pedido nº {pedido.numero}</span>
      </nav>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold sm:text-4xl">Pedido nº {pedido.numero}</h1>
        <SeloPedido situacao={pedido.situacao} atrasado={pedido.atrasado} />
        {pedido.pago_em ? <span className="text-sm text-muted-foreground">Pago {formatarDataHora(pedido.pago_em)}</span> : null}
      </div>

      {pedido.devolucao_pendente ? (
        <p role="status" className="rounded-2xl bg-creme-sol p-3 text-sm font-semibold">
          Devolução pendente: o Mercado Pago ainda não confirmou. O sistema tenta de novo toda vez que o pedido é aberto.
        </p>
      ) : null}
      {pedido.email_pendente || !emailLigado() ? (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-nevoa p-3 text-sm">
          <Mail aria-hidden className="size-4 text-magenta" />
          {emailLigado() ? "E-mail ao cliente pendente: o sistema tenta de novo toda vez que o pedido é aberto." : "E-mails desligados: o cliente não recebe os avisos."}
        </p>
      ) : null}
      {pedido.situacao === "cancelado" && pedido.motivo_cancelamento ? (
        <p className="rounded-2xl bg-nevoa p-3 text-sm">Cancelado: {pedido.motivo_cancelamento}</p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="flex flex-col gap-4">
          <ItensParaSeparar pedido={ref} itens={pedido.itens} situacao={pedido.situacao} administrador={administrador} />
          {pedido.situacao === "pronto" ? <Entregar pedido={ref} nome={pedido.cliente.nome} /> : null}
        </div>
        <div className="flex flex-col gap-4">
          <Cartao titulo="Quem vai retirar" icone={<User aria-hidden className="size-4 text-magenta" />}>
            <p>{pedido.cliente.nome}</p>
            <p className="text-sm text-muted-foreground">{celular(pedido.cliente.celular)}</p>
            <p className="text-sm text-muted-foreground">{pedido.cliente.email}</p>
          </Cartao>
          <Cartao titulo="Pagamento" icone={<Wallet aria-hidden className="size-4 text-magenta" />}>
            <p>
              {pedido.forma_pagamento === "cartao_credito" ? "Cartão" : pedido.forma_pagamento === "pix" ? "Pix" : "Mercado Pago"} ·{" "}
              {formatarMoeda(pedido.total_centavos)}
            </p>
            {pedido.devolvido_centavos > 0 ? (
              <p className="text-sm text-muted-foreground">{formatarMoeda(pedido.devolvido_centavos)} devolvidos</p>
            ) : null}
          </Cartao>
          <Cartao titulo="Histórico" icone={<Clock aria-hidden className="size-4 text-magenta" />}>
            <ol className="flex flex-col gap-1.5 text-sm">
              {pedido.historico.map((h, i) => (
                <li key={i}>
                  <span className="text-muted-foreground">{formatarDataHora(h.quando)}</span> · {h.texto}
                  {h.quem ? <span className="text-muted-foreground"> ({h.quem})</span> : null}
                </li>
              ))}
            </ol>
          </Cartao>
          {administrador && (pedido.situacao === "pago" || pedido.situacao === "pronto") ? (
            <CancelarEDevolver pedido={ref} valorCentavos={aDevolver} itens={pedido.itens.filter((i) => !i.faltou).length} />
          ) : null}
        </div>
      </div>
    </div>
  )
}
