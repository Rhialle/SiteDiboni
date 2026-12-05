import { createHmac } from "node:crypto"

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { conferirAssinatura, consultarPagamento, criarPreferencia, devolverPagamento } from "./mercado-pago"

const SEGREDO = "segredo-de-teste"

function assinar(dataId: string, requisicao: string, ts: number): string {
  const v1 = createHmac("sha256", SEGREDO).update(`id:${dataId};request-id:${requisicao};ts:${ts};`).digest("hex")
  return `ts=${ts},v1=${v1}`
}

describe("assinatura do aviso do Mercado Pago", () => {
  const agora = 1_800_000_000_000
  const ts = Math.floor(agora / 1000)

  it("aceita a assinatura certa", () => {
    expect(conferirAssinatura({ assinatura: assinar("123", "req-1", ts), requisicao: "req-1" }, "123", SEGREDO)).toBe(true)
  })

  it("recusa a assinatura com um caractere trocado", () => {
    const certa = assinar("123", "req-1", ts)
    const errada = certa.slice(0, -1) + (certa.endsWith("0") ? "1" : "0")
    expect(conferirAssinatura({ assinatura: errada, requisicao: "req-1" }, "123", SEGREDO)).toBe(false)
  })

  it("recusa o aviso sem assinatura", () => {
    expect(conferirAssinatura({ assinatura: null, requisicao: "req-1" }, "123", SEGREDO)).toBe(false)
  })

  it("aceita o reenvio de um aviso antigo (o Mercado Pago reenvia com o ts original)", () => {
    const doisDiasAntes = ts - 2 * 24 * 60 * 60
    expect(conferirAssinatura({ assinatura: assinar("123", "req-1", doisDiasAntes), requisicao: "req-1" }, "123", SEGREDO)).toBe(true)
  })

  it("aceita o ts em milissegundos", () => {
    expect(conferirAssinatura({ assinatura: assinar("123", "req-1", agora), requisicao: "req-1" }, "123", SEGREDO)).toBe(true)
  })
})

describe("chamadas ao Mercado Pago", () => {
  const chamadas: { url: string; init: RequestInit }[] = []
  let resposta: { status: number; corpo: unknown } = { status: 200, corpo: {} }

  beforeEach(() => {
    chamadas.length = 0
    resposta = { status: 200, corpo: {} }
    vi.stubEnv("MERCADO_PAGO_ACCESS_TOKEN", "teste-falso")
    vi.stubEnv("MERCADO_PAGO_WEBHOOK_SECRET", SEGREDO)
    vi.stubEnv("MERCADO_PAGO_API_URL", "http://mp.teste")
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://loja.teste")
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321")
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      chamadas.push({ url, init })
      return new Response(JSON.stringify(resposta.corpo), { status: resposta.status })
    })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  const pedido = {
    pedidoId: 7,
    numero: 1046,
    codigo: "c0d1g0",
    totalCentavos: 5340,
    cliente: { nome: "Ana Teste", email: "ana@exemplo.test", cpf: "52998224725" },
    expiraEm: new Date("2026-12-04T15:30:00Z"),
  }

  it("a preferência leva um item só com o total, à vista, sem boleto nem débito", async () => {
    resposta.corpo = { id: "pref-1", init_point: "http://mp.teste/checkout/pref-1" }
    const r = await criarPreferencia(pedido)
    expect(r).toEqual({ id: "pref-1", urlPagamento: "http://mp.teste/checkout/pref-1" })
    expect(chamadas[0].url).toBe("http://mp.teste/checkout/preferences")
    const corpo = JSON.parse(String(chamadas[0].init.body))
    expect(corpo.items).toEqual([{ id: "1046", title: "Pedido nº 1046 na Di Boni", quantity: 1, currency_id: "BRL", unit_price: 53.4 }])
    expect(corpo.payment_methods.installments).toBe(1)
    const excluidos = corpo.payment_methods.excluded_payment_types.map((t: { id: string }) => t.id)
    expect(excluidos).toEqual(expect.arrayContaining(["ticket", "debit_card", "digital_currency", "digital_wallet"]))
    expect(excluidos).not.toContain("credit_card")
    expect(corpo.external_reference).toBe("c0d1g0")
    expect(corpo.back_urls.success).toBe("http://loja.teste/pedido/c0d1g0")
    expect(corpo.notification_url).toBe("http://loja.teste/api/mercado-pago/aviso")
    expect(corpo.expires).toBe(true)
    expect(new Headers(chamadas[0].init.headers).get("authorization")).toBe("Bearer teste-falso")
  })

  it("com Pix escolhido, o cartão fica de fora", async () => {
    resposta.corpo = { id: "pref-2", init_point: "x" }
    await criarPreferencia({ ...pedido, meio: "pix" })
    const corpo = JSON.parse(String(chamadas[0].init.body))
    expect(corpo.payment_methods.excluded_payment_types.map((t: { id: string }) => t.id)).toContain("credit_card")
  })

  it("a consulta converte o valor em centavos e lê o pedido e o link do Pix", async () => {
    resposta.corpo = {
      id: 99,
      status: "pending",
      transaction_amount: 53.4,
      payment_type_id: "bank_transfer",
      external_reference: "7",
      point_of_interaction: { transaction_data: { ticket_url: "http://pix.teste/99" } },
    }
    expect(await consultarPagamento("99")).toEqual({
      id: "99",
      status: "pending",
      valorCentavos: 5340,
      tipo: "bank_transfer",
      referencia: "7",
      linkPix: "http://pix.teste/99",
    })
    expect(chamadas[0].url).toBe("http://mp.teste/v1/payments/99")
  })

  it("a devolução manda a chave de idempotência", async () => {
    await devolverPagamento("99")
    expect(chamadas[0].url).toBe("http://mp.teste/v1/payments/99/refunds")
    expect(new Headers(chamadas[0].init.headers).get("x-idempotency-key")).toBe("devolucao-local-99")
  })

  it("a devolução parcial manda o valor e a chave da devolução", async () => {
    await devolverPagamento("99", { devolucaoId: 5, valorCentavos: 990 })
    expect(JSON.parse(String(chamadas[0].init.body))).toEqual({ amount: 9.9 })
    expect(new Headers(chamadas[0].init.headers).get("x-idempotency-key")).toBe("devolucao-parcial-local-5")
  })

  it("a chave de devolução leva o prefixo do banco", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co")
    await devolverPagamento("99")
    expect(new Headers(chamadas[0].init.headers).get("x-idempotency-key")).toBe("devolucao-abc-99")
  })

  it("toda chamada ao Mercado Pago tem limite de tempo", async () => {
    await devolverPagamento("99")
    expect(chamadas[0].init.signal).toBeInstanceOf(AbortSignal)
  })

  it("pagamento já devolvido (4296) não é erro", async () => {
    resposta = { status: 400, corpo: { cause: [{ code: 4296 }] } }
    await expect(devolverPagamento("99")).resolves.toBeUndefined()
  })

  it("um erro do Mercado Pago não mostra o token", async () => {
    resposta = { status: 500, corpo: {} }
    await expect(consultarPagamento("99")).rejects.toThrow(/500/)
    await expect(consultarPagamento("99")).rejects.not.toThrow(/teste-falso/)
  })
})
