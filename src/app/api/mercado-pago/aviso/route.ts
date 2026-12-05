import { NextResponse, type NextRequest } from "next/server"

import { conferirAssinatura } from "@/lib/pagamento/mercado-pago"
import { processarPagamento } from "@/lib/pagamento/processar"

// Aviso do Mercado Pago (S10): só segue com a assinatura certa; o resto é perguntado ao Mercado Pago.
export async function POST(request: NextRequest) {
  const corpo = (await request.json().catch(() => null)) as { type?: string; data?: { id?: string | number } } | null
  const parametros = request.nextUrl.searchParams
  const tipo = parametros.get("type") ?? parametros.get("topic") ?? corpo?.type
  const dataId = String(parametros.get("data.id") ?? corpo?.data?.id ?? "")

  if (tipo !== "payment" || !dataId) return NextResponse.json({ ok: true })

  const assinaturaCerta = conferirAssinatura(
    { assinatura: request.headers.get("x-signature"), requisicao: request.headers.get("x-request-id") },
    dataId,
    process.env.MERCADO_PAGO_WEBHOOK_SECRET ?? "",
  )
  if (!assinaturaCerta) return NextResponse.json({ erro: "assinatura" }, { status: 401 })

  try {
    await processarPagamento(dataId)
    return NextResponse.json({ ok: true })
  } catch (erro) {
    console.error("Aviso do Mercado Pago:", erro instanceof Error ? erro.message : erro)
    return NextResponse.json({ erro: "tente de novo" }, { status: 500 })
  }
}
