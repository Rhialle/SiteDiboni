// Fase 3.2: o que acontece depois do Mercado Pago (S10 a S19), com o Mercado Pago de mentira.
import { expect, test } from "@playwright/test"

import { movimentarTeste, pedidosTeste, saidasDoSiteTeste, saldoDaVariacaoTeste } from "./apoio/banco"
import { irAoPagamento, limparMercadoPagoFalso, MERCADO_PAGO_FALSO } from "./apoio/loja"
import { entrarComoAdministrador } from "./apoio/navegador"
import {
  criarCategoriaTeste,
  criarUsuarioTeste,
  limparCatalogo,
  limparUsuarios,
  produtoNaLojaTeste,
  restaurarConfiguracoes,
} from "./apoio/supabase"

const DONA = { email: "dona@loja.test", senha: "SenhaDona123", nome: "Dona", papel: "administrador" as const }
let dona = ""
let confeitaria = ""

test.beforeEach(async ({ request }) => {
  await limparMercadoPagoFalso(request)
  await limparUsuarios()
  await limparCatalogo()
  await restaurarConfiguracoes()
  dona = await criarUsuarioTeste(DONA)
  confeitaria = await criarCategoriaTeste("Confeitaria")
})

async function forminha(estoque = 10) {
  return produtoNaLojaTeste({ nome: "Forminha de papel", categoriaId: confeitaria, precoCentavos: 1500, estoque, usuarioId: dona })
}

test("Pix aprovado: Pedido pago!, o estoque baixa e a sacola esvazia", async ({ page }) => {
  const produto = await forminha()
  await irAoPagamento(page, [{ formaId: produto.formaId, quantidade: 2 }])
  await page.getByRole("button", { name: "Aprovar com Pix" }).click()

  await expect(page.getByRole("heading", { name: "Pedido pago!", level: 1 })).toBeVisible()
  await expect(page.getByText("Pedido nº 1001").filter({ visible: true })).toBeVisible()
  await expect(page.getByText("Pago com Pix").filter({ visible: true })).toBeVisible()
  await expect(page.getByRole("link", { name: "Sacola", exact: true }).filter({ visible: true })).toBeVisible()
  expect(await saldoDaVariacaoTeste(produto.variacaoId)).toBe(8)
  expect(await pedidosTeste()).toMatchObject([{ numero: 1001, situacao: "pago" }])
})

test("pago sem o aviso chegar: a página de volta resolve sozinha", async ({ page }) => {
  const produto = await forminha()
  await irAoPagamento(page, [{ formaId: produto.formaId, quantidade: 1 }])
  await page.getByRole("button", { name: "Pagar sem avisar" }).click()

  await expect(page.getByRole("heading", { name: "Pedido pago!", level: 1 })).toBeVisible()
  expect(await saldoDaVariacaoTeste(produto.variacaoId)).toBe(9)
})

test("cartão recusado e tentar de novo no mesmo pedido", async ({ page }) => {
  const produto = await forminha()
  await irAoPagamento(page, [{ formaId: produto.formaId, quantidade: 1 }], "Cartão de crédito")
  await page.getByRole("button", { name: "Recusar cartão" }).click()

  await expect(page.getByRole("heading", { name: "O pagamento não foi aprovado", level: 1 })).toBeVisible()
  await page.getByRole("button", { name: "Tentar de novo com cartão" }).click()
  await page.getByRole("button", { name: "Aprovar com cartão" }).click()

  await expect(page.getByRole("heading", { name: "Pedido pago!", level: 1 })).toBeVisible()
  await expect(page.getByText("Pago com cartão").filter({ visible: true })).toBeVisible()
  expect(await pedidosTeste()).toMatchObject([{ numero: 1001, situacao: "pago" }])
})

test("Pix pendente: esperando, e a página mostra o pago sozinha quando o Pix cai", async ({ page, request }) => {
  const produto = await forminha()
  await irAoPagamento(page, [{ formaId: produto.formaId, quantidade: 1 }])
  await page.getByRole("button", { name: "Gerar Pix e não pagar" }).click()

  await expect(page.getByRole("heading", { name: "Esperando o seu Pix", level: 1 })).toBeVisible()
  await expect(page.getByRole("link", { name: "Abrir o Pix de novo" })).toHaveAttribute("href", /localhost:3005\/pix\//)

  const pagamentos = (await (await request.get(`${MERCADO_PAGO_FALSO}/__teste/pagamentos`)).json()) as { id: number; status: string }[]
  const pendente = pagamentos.find((p) => p.status === "pending")!
  await request.post(`${MERCADO_PAGO_FALSO}/__teste/aprovar/${pendente.id}`)

  await expect(page.getByRole("heading", { name: "Pedido pago!", level: 1 })).toBeVisible({ timeout: 15_000 })
})

test("a última unidade foi vendida no balcão antes da aprovação: devolve o valor", async ({ page, request }) => {
  const produto = await forminha(1)
  await irAoPagamento(page, [{ formaId: produto.formaId, quantidade: 1 }])
  await movimentarTeste({ variacaoId: produto.variacaoId, tipo: "perda_avaria", quantidade: -1, motivo: "vendida no balcão", usuarioId: dona })
  await page.getByRole("button", { name: "Aprovar com Pix" }).click()

  await expect(page.getByRole("heading", { name: "Não deu para separar", level: 1 })).toBeVisible()
  expect(await saldoDaVariacaoTeste(produto.variacaoId)).toBe(0)
  const devolucoes = (await (await request.get(`${MERCADO_PAGO_FALSO}/__teste/devolucoes`)).json()) as string[]
  expect(devolucoes).toHaveLength(1)
  expect(await pedidosTeste()).toMatchObject([{ situacao: "devolvido" }])
})

test("aviso sem assinatura é recusado", async ({ request }) => {
  const resposta = await request.post("/api/mercado-pago/aviso?data.id=1&type=payment", { data: { type: "payment", data: { id: "1" } } })
  expect(resposta.status()).toBe(401)
})

test("a venda do site aparece no histórico do estoque como Venda no site, feita pela Loja online", async ({ page }) => {
  const produto = await forminha()
  await irAoPagamento(page, [{ formaId: produto.formaId, quantidade: 3 }])
  await page.getByRole("button", { name: "Aprovar com Pix" }).click()
  await expect(page.getByRole("heading", { name: "Pedido pago!", level: 1 })).toBeVisible()

  await entrarComoAdministrador(page, DONA)
  await page.goto(`/estoque/movimentacoes?variacao=${produto.variacaoId}`)
  const linha = page.getByRole("row").filter({ hasText: "Venda no site" })
  await expect(linha).toContainText("Loja online")
  await expect(linha).toContainText("-3 un")
})

test("a devolução que falha não diz que devolveu; quando o Mercado Pago volta, a página conclui", async ({ page, request }) => {
  const produto = await forminha(1)
  await irAoPagamento(page, [{ formaId: produto.formaId, quantidade: 1 }])
  await movimentarTeste({ variacaoId: produto.variacaoId, tipo: "perda_avaria", quantidade: -1, motivo: "vendida no balcão", usuarioId: dona })
  await request.post(`${MERCADO_PAGO_FALSO}/__teste/devolucoes-falham`, { data: { falhar: true } })
  await page.getByRole("button", { name: "Aprovar com Pix" }).click()

  await expect(page.getByRole("heading", { name: "Não deu para separar", level: 1 })).toBeVisible()
  await expect(page.getByText(/Estamos devolvendo o valor inteiro/).filter({ visible: true })).toBeVisible()
  await expect(page.getByText(/Devolvemos o valor inteiro/)).toHaveCount(0)

  await request.post(`${MERCADO_PAGO_FALSO}/__teste/devolucoes-falham`, { data: { falhar: false } })
  await page.reload()
  await expect(page.getByText(/Devolvemos o valor inteiro/).filter({ visible: true })).toBeVisible()
  const devolucoes = (await (await request.get(`${MERCADO_PAGO_FALSO}/__teste/devolucoes`)).json()) as string[]
  expect(devolucoes).toHaveLength(1)
})

test("pago com o saldo do Mercado Pago: a página não diz que foi Pix", async ({ page }) => {
  const produto = await forminha()
  await irAoPagamento(page, [{ formaId: produto.formaId, quantidade: 1 }])
  await page.getByRole("button", { name: "Aprovar com saldo do Mercado Pago" }).click()

  await expect(page.getByRole("heading", { name: "Pedido pago!", level: 1 })).toBeVisible()
  await expect(page.getByText("Pago pelo Mercado Pago").filter({ visible: true })).toBeVisible()
  await expect(page.getByText("Pago com Pix")).toHaveCount(0)
})

test("o aviso assinado sozinho deixa o pedido pago, e o mesmo aviso de novo não tira outra vez", async ({ page, request }) => {
  const produto = await forminha()
  await irAoPagamento(page, [{ formaId: produto.formaId, quantidade: 2 }])
  await page.getByRole("button", { name: "Gerar Pix e não pagar" }).click()
  await expect(page.getByRole("heading", { name: "Esperando o seu Pix", level: 1 })).toBeVisible()
  await page.goto("/")

  const pagamentos = (await (await request.get(`${MERCADO_PAGO_FALSO}/__teste/pagamentos`)).json()) as { id: number; status: string }[]
  const pendente = pagamentos.find((p) => p.status === "pending")!
  await request.post(`${MERCADO_PAGO_FALSO}/__teste/aprovar/${pendente.id}`)
  expect(await pedidosTeste()).toMatchObject([{ situacao: "pago" }])
  expect(await saidasDoSiteTeste()).toBe(1)
  expect(await saldoDaVariacaoTeste(produto.variacaoId)).toBe(8)

  await request.post(`${MERCADO_PAGO_FALSO}/__teste/reavisar/${pendente.id}`)
  expect(await saidasDoSiteTeste()).toBe(1)
  expect(await saldoDaVariacaoTeste(produto.variacaoId)).toBe(8)
})
