// Mercado Pago de mentira para os testes de tela (S21): guarda preferências e pagamentos em memória,
// tem a página de pagamento com botões que aprovam, recusam ou deixam o Pix pendente, manda o aviso
// assinado ao site e devolve. Roda na porta 3005 (playwright.config.ts).
import { createHmac, randomUUID } from "node:crypto"
import { createServer } from "node:http"

const PORTA = Number(process.env.PORTA_MERCADO_PAGO_FALSO || 3005)
const SEGREDO = process.env.MERCADO_PAGO_WEBHOOK_SECRET || "segredo-de-teste"
const BASE = `http://localhost:${PORTA}`

let preferencias = new Map()
let pagamentos = new Map()
let devolucoes = []
let devolucoesComValor = []
let proximoPagamento = 1
let devolucoesFalham = false
let emails = []
let emailsFalham = false

function json(res, status, corpo) {
  res.writeHead(status, { "Content-Type": "application/json" })
  res.end(JSON.stringify(corpo))
}

async function lerCorpo(req) {
  let texto = ""
  for await (const parte of req) texto += parte
  if (!texto) return {}
  try {
    return JSON.parse(texto)
  } catch {
    return Object.fromEntries(new URLSearchParams(texto))
  }
}

async function avisar(pagamento) {
  const pref = preferencias.get(pagamento.preferencia)
  if (!pref?.notification_url) return
  const ts = Math.floor(Date.now() / 1000)
  const requisicao = randomUUID()
  const v1 = createHmac("sha256", SEGREDO).update(`id:${pagamento.id};request-id:${requisicao};ts:${ts};`).digest("hex")
  const url = `${pref.notification_url}?data.id=${pagamento.id}&type=payment`
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": requisicao },
      body: JSON.stringify({ type: "payment", action: "payment.updated", data: { id: String(pagamento.id) } }),
    })
  } catch (erro) {
    console.error("aviso falhou", erro)
  }
}

function paginaDePagamento(pref) {
  const total = pref.items.reduce((s, i) => s + i.unit_price * i.quantity, 0).toFixed(2)
  const excluidos = (pref.payment_methods?.excluded_payment_types ?? []).map((t) => t.id)
  const botao = (acao, texto) =>
    `<form method="post" action="/checkout/${pref.id}/${acao}"><button type="submit">${texto}</button></form>`
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Mercado Pago de mentira</title></head>
<body><h1>Mercado Pago de mentira</h1><p>${pref.items[0].title}: R$ ${total}</p>
${excluidos.includes("bank_transfer") ? "" : botao("pix", "Aprovar com Pix")}
${excluidos.includes("credit_card") ? "" : botao("cartao", "Aprovar com cartão")}
${excluidos.includes("credit_card") ? "" : botao("recusar", "Recusar cartão")}
${excluidos.includes("bank_transfer") ? "" : botao("pendente", "Gerar Pix e não pagar")}
${botao("silencioso", "Pagar sem avisar")}
${botao("saldo", "Aprovar com saldo do Mercado Pago")}
</body></html>`
}

const servidor = createServer(async (req, res) => {
  const url = new URL(req.url, BASE)
  const caminho = url.pathname

  if (req.method === "POST" && caminho === "/checkout/preferences") {
    const corpo = await lerCorpo(req)
    const id = `pref-${randomUUID().slice(0, 8)}`
    preferencias.set(id, { ...corpo, id })
    return json(res, 201, { id, init_point: `${BASE}/checkout/${id}` })
  }

  const pagina = caminho.match(/^\/checkout\/(pref-[\w-]+)$/)
  if (req.method === "GET" && pagina) {
    const pref = preferencias.get(pagina[1])
    if (!pref) return json(res, 404, { message: "preferência não existe" })
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
    return res.end(paginaDePagamento(pref))
  }

  const acao = caminho.match(/^\/checkout\/(pref-[\w-]+)\/(pix|cartao|recusar|pendente|silencioso|saldo)$/)
  if (req.method === "POST" && acao) {
    const pref = preferencias.get(acao[1])
    if (!pref) return json(res, 404, {})
    const tipo = { pix: "bank_transfer", cartao: "credit_card", recusar: "credit_card", pendente: "bank_transfer", silencioso: "bank_transfer", saldo: "account_money" }[acao[2]]
    const status = { pix: "approved", cartao: "approved", recusar: "rejected", pendente: "pending", silencioso: "approved", saldo: "approved" }[acao[2]]
    const id = proximoPagamento++
    const pagamento = {
      id,
      preferencia: pref.id,
      status,
      status_detail: status === "rejected" ? "cc_rejected_other_reason" : status,
      transaction_amount: pref.items.reduce((s, i) => s + i.unit_price * i.quantity, 0),
      payment_type_id: tipo,
      external_reference: pref.external_reference,
      point_of_interaction: status === "pending" ? { transaction_data: { ticket_url: `${BASE}/pix/${id}` } } : undefined,
    }
    pagamentos.set(String(id), pagamento)
    if (acao[2] !== "silencioso") await avisar(pagamento)
    const volta = pref.back_urls?.[status === "approved" ? "success" : status === "pending" ? "pending" : "failure"]
    res.writeHead(303, { Location: `${volta}?payment_id=${id}&status=${status}&external_reference=${pref.external_reference}` })
    return res.end()
  }

  const pix = caminho.match(/^\/pix\/(\d+)$/)
  if (req.method === "GET" && pix) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
    return res.end(`<!doctype html><html lang="pt-BR"><body><h1>Pix de mentira nº ${pix[1]}</h1></body></html>`)
  }

  const consulta = caminho.match(/^\/v1\/payments\/(\d+)$/)
  if (req.method === "GET" && consulta) {
    const pagamento = pagamentos.get(consulta[1])
    return pagamento ? json(res, 200, pagamento) : json(res, 404, { message: "not found" })
  }

  // Aceita também pagamentos criados direto no banco pelos testes (ids que o falso não conhece).
  const devolucao = caminho.match(/^\/v1\/payments\/([\w-]+)\/refunds$/)
  if (req.method === "POST" && devolucao) {
    const pagamento = pagamentos.get(devolucao[1]) ?? { id: devolucao[1], status: "approved" }
    if (devolucoesFalham) return json(res, 500, { message: "fora do ar" })
    if (pagamento.status === "refunded") return json(res, 400, { cause: [{ code: 4296 }] })
    const corpo = await lerCorpo(req)
    if (corpo.amount === undefined) pagamento.status = "refunded"
    devolucoes.push(devolucao[1])
    devolucoesComValor.push({ pagamento: devolucao[1], valor: corpo.amount ?? null })
    return json(res, 201, { id: devolucoes.length, payment_id: Number(devolucao[1]), status: "approved" })
  }

  // Controles só dos testes.
  const aprovar = caminho.match(/^\/__teste\/aprovar\/(\d+)$/)
  if (req.method === "POST" && aprovar) {
    const pagamento = pagamentos.get(aprovar[1])
    if (!pagamento) return json(res, 404, {})
    pagamento.status = "approved"
    pagamento.point_of_interaction = undefined
    await avisar(pagamento)
    return json(res, 200, pagamento)
  }
  const reavisar = caminho.match(/^\/__teste\/reavisar\/(\d+)$/)
  if (req.method === "POST" && reavisar) {
    const pagamento = pagamentos.get(reavisar[1])
    if (!pagamento) return json(res, 404, {})
    await avisar(pagamento)
    return json(res, 200, pagamento)
  }
  if (req.method === "POST" && caminho === "/__teste/devolucoes-falham") {
    devolucoesFalham = (await lerCorpo(req)).falhar === true
    return json(res, 200, { devolucoesFalham })
  }
  if (req.method === "GET" && caminho === "/__teste/devolucoes") return json(res, 200, devolucoes)
  if (req.method === "GET" && caminho === "/__teste/devolucoes-com-valor") return json(res, 200, devolucoesComValor)

  // Resend de mentira (fase 3.3): guarda os e-mails para os testes conferirem.
  if (req.method === "POST" && caminho === "/emails") {
    if (emailsFalham) return json(res, 500, { message: "fora do ar" })
    const corpo = await lerCorpo(req)
    emails.push({ to: corpo.to, subject: corpo.subject, html: corpo.html })
    return json(res, 200, { id: `email-${emails.length}` })
  }
  if (req.method === "GET" && caminho === "/__teste/emails") return json(res, 200, emails)
  if (req.method === "POST" && caminho === "/__teste/emails-falham") {
    emailsFalham = (await lerCorpo(req)).falhar === true
    return json(res, 200, { emailsFalham })
  }
  if (req.method === "GET" && caminho === "/__teste/pagamentos") return json(res, 200, [...pagamentos.values()])
  if (req.method === "POST" && caminho === "/__teste/limpar") {
    preferencias = new Map()
    pagamentos = new Map()
    devolucoes = []
    devolucoesComValor = []
    devolucoesFalham = false
    emails = []
    emailsFalham = false
    return json(res, 200, {})
  }
  if (req.method === "GET" && caminho === "/") return json(res, 200, { ok: true })

  return json(res, 404, { message: "rota do Mercado Pago de mentira não existe" })
})

servidor.listen(PORTA, () => console.log(`Mercado Pago de mentira em ${BASE}`))
