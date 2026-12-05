import "server-only"

import { createHmac, timingSafeEqual } from "node:crypto"

import { enderecoDoSiteEmPublicacao } from "@/lib/loja/publicacao"

// Mercado Pago pelo Checkout Pro (G3, S9 a S13). As chaves ficam só no servidor (S20): o token e o
// segredo dos avisos vêm das variáveis que o usuário cola na Vercel. Nos testes, MERCADO_PAGO_API_URL
// aponta para o Mercado Pago de mentira (e2e/apoio/mercado-pago-falso.mjs).

function apiUrl(): string {
  return (process.env.MERCADO_PAGO_API_URL || "https://api.mercadopago.com").replace(/\/$/, "")
}

// Endereço do site para a volta do cliente e para os avisos (A3).
export function enderecoDoSite(): string {
  return enderecoDoSiteEmPublicacao()
}

// A7: as chaves que impedem repetir uma devolução ou um e-mail levam o banco em uso, para o banco
// de teste e o de produção nunca se confundirem (a primeira parte do endereço do Supabase).
export function prefixoDoBanco(): string {
  try {
    const host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname
    if (!host || host === "localhost" || /^[\d.]+$/.test(host)) return "local"
    return host.split(".")[0]
  } catch {
    return "local"
  }
}

export function pagamentoLigado(): boolean {
  return Boolean(process.env.MERCADO_PAGO_ACCESS_TOKEN && process.env.MERCADO_PAGO_WEBHOOK_SECRET)
}

async function chamar(caminho: string, init: { method?: string; body?: unknown; cabecalhos?: Record<string, string> } = {}) {
  const token = process.env.MERCADO_PAGO_ACCESS_TOKEN
  if (!token) throw new Error("Mercado Pago sem token")
  const resposta = await fetch(`${apiUrl()}${caminho}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...init.cabecalhos,
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
    // Um serviço pendurado não pode prender a tela: desiste em 8 s e tenta de novo depois.
    signal: AbortSignal.timeout(8000),
  })
  const corpo: unknown = await resposta.json().catch(() => null)
  return { ok: resposta.ok, status: resposta.status, corpo }
}

export type PreferenciaPedido = {
  numero: number
  codigo: string
  totalCentavos: number
  cliente: { nome: string; email: string; cpf: string }
  expiraEm: Date
  meio?: "pix" | "cartao"
}

export async function criarPreferencia(p: PreferenciaPedido): Promise<{ id: string; urlPagamento: string }> {
  const site = enderecoDoSite()
  const volta = `${site}/pedido/${p.codigo}`
  // S9: só Pix e cartão de crédito à vista (sem boleto, débito, pré-pago, Linha de Crédito ou carteira).
  const excluidos = ["ticket", "debit_card", "prepaid_card", "atm", "digital_currency", "digital_wallet"]
  if (p.meio === "pix") excluidos.push("credit_card")
  if (p.meio === "cartao") excluidos.push("bank_transfer")

  const r = await chamar("/checkout/preferences", {
    method: "POST",
    body: {
      items: [
        {
          id: String(p.numero),
          title: `Pedido nº ${p.numero} na Di Boni`,
          quantity: 1,
          currency_id: "BRL",
          unit_price: p.totalCentavos / 100,
        },
      ],
      payer: { name: p.cliente.nome, email: p.cliente.email, identification: { type: "CPF", number: p.cliente.cpf } },
      // A6: o código secreto do pedido, e não o número em sequência.
      external_reference: p.codigo,
      back_urls: { success: volta, pending: volta, failure: volta },
      auto_return: "approved",
      notification_url: `${site}/api/mercado-pago/aviso`,
      payment_methods: {
        excluded_payment_types: excluidos.map((id) => ({ id })),
        installments: 1,
        default_installments: 1,
      },
      expires: true,
      expiration_date_from: new Date().toISOString(),
      expiration_date_to: p.expiraEm.toISOString(),
    },
  })
  if (!r.ok) throw new Error(`Mercado Pago recusou a preferência (HTTP ${r.status})`)
  const corpo = r.corpo as { id?: string; init_point?: string }
  if (!corpo?.id || !corpo.init_point) throw new Error("Mercado Pago não devolveu o endereço de pagamento")
  return { id: corpo.id, urlPagamento: corpo.init_point }
}

export type PagamentoMercadoPago = {
  id: string
  status: string
  valorCentavos: number
  tipo: string
  referencia: string
  linkPix: string | null
}

export async function consultarPagamento(id: string): Promise<PagamentoMercadoPago> {
  const r = await chamar(`/v1/payments/${encodeURIComponent(id)}`)
  if (!r.ok) throw new Error(`Mercado Pago não achou o pagamento (HTTP ${r.status})`)
  const p = r.corpo as {
    id: number | string
    status: string
    transaction_amount: number
    payment_type_id: string
    external_reference: string
    point_of_interaction?: { transaction_data?: { ticket_url?: string } }
  }
  return {
    id: String(p.id),
    status: p.status,
    valorCentavos: Math.round(p.transaction_amount * 100),
    tipo: p.payment_type_id,
    referencia: String(p.external_reference ?? ""),
    linkPix: p.point_of_interaction?.transaction_data?.ticket_url ?? null,
  }
}

// Devolução do valor inteiro (G5, S12, S13) ou de parte dele (P9, P14). "Já devolvido" (4296)
// conta como feito.
export async function devolverPagamento(id: string, parcial?: { devolucaoId: number; valorCentavos: number }): Promise<void> {
  const r = await chamar(`/v1/payments/${encodeURIComponent(id)}/refunds`, {
    method: "POST",
    body: parcial ? { amount: parcial.valorCentavos / 100 } : {},
    cabecalhos: {
      "X-Idempotency-Key": parcial ? `devolucao-parcial-${prefixoDoBanco()}-${parcial.devolucaoId}` : `devolucao-${prefixoDoBanco()}-${id}`,
    },
  })
  if (r.ok) return
  const causas = (r.corpo as { cause?: { code?: number | string }[] } | null)?.cause ?? []
  if (causas.some((c) => Number(c.code) === 4296)) return
  throw new Error(`Mercado Pago recusou a devolução (HTTP ${r.status})`)
}

// Assinatura do aviso (S10): x-signature "ts=<segundos>,v1=<hex>"; manifesto
// "id:<data.id>;request-id:<x-request-id>;ts:<ts>;" em HMAC-SHA256 com o segredo dos avisos.
export function conferirAssinatura(
  cabecalhos: { assinatura: string | null; requisicao: string | null },
  dataId: string,
  segredo: string,
): boolean {
  if (!cabecalhos.assinatura || !cabecalhos.requisicao || !dataId || !segredo) return false
  const partes = Object.fromEntries(
    cabecalhos.assinatura.split(",").map((parte) => {
      const [chave, ...valor] = parte.split("=")
      return [chave.trim(), valor.join("=").trim()]
    }),
  )
  const v1 = partes.v1
  if (!partes.ts || !/^\d+$/.test(partes.ts) || !v1 || !/^[0-9a-f]+$/i.test(v1)) return false
  // Sem janela de tempo: o Mercado Pago reenvia o aviso com o ts original (inclusive para a nova
  // tentativa de uma devolução), e repetir um aviso não muda nada (o banco trata cada pagamento uma vez).
  const manifesto = `id:${dataId.toLowerCase()};request-id:${cabecalhos.requisicao};ts:${partes.ts};`
  const esperado = createHmac("sha256", segredo).update(manifesto).digest()
  const recebido = Buffer.from(v1, "hex")
  return recebido.length === esperado.length && timingSafeEqual(recebido, esperado)
}
