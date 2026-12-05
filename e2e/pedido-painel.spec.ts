// Fase 3.3: o pedido no painel (P6 a P15), com o Mercado Pago e o Resend de mentira.
import { expect, test, type APIRequestContext, type Page } from "@playwright/test"

import { pedidoPagoTeste, saldoDaVariacaoTeste } from "./apoio/banco"
import { limparMercadoPagoFalso, MERCADO_PAGO_FALSO } from "./apoio/loja"
import { entrar, entrarComoAdministrador } from "./apoio/navegador"
import { criarCategoriaTeste, criarUsuarioTeste, limparCatalogo, limparUsuarios, produtoNaLojaTeste, restaurarConfiguracoes } from "./apoio/supabase"

const DONA = { email: "dona@loja.test", senha: "SenhaDona123", nome: "Dona", papel: "administrador" as const }
const FUNC = { email: "func@loja.test", senha: "SenhaFunc123", nome: "Joana", papel: "funcionario" as const }
let dona = ""

test.beforeEach(async ({ request }) => {
  await limparMercadoPagoFalso(request)
  await limparUsuarios()
  await limparCatalogo()
  await restaurarConfiguracoes()
  dona = await criarUsuarioTeste(DONA)
  await criarUsuarioTeste(FUNC)
})

async function pedidoDeDois() {
  const confeitaria = await criarCategoriaTeste("Confeitaria")
  const forminha = await produtoNaLojaTeste({ nome: "Forminha de papel", categoriaId: confeitaria, precoCentavos: 1500, estoque: 10, usuarioId: dona })
  const granulado = await produtoNaLojaTeste({ nome: "Granulado colorido", categoriaId: confeitaria, precoCentavos: 990, estoque: 10, usuarioId: dona })
  const pedido = await pedidoPagoTeste(
    [
      { formaId: forminha.formaId, quantidade: 1 },
      { formaId: granulado.formaId, quantidade: 1 },
    ],
    2490,
  )
  return { pedido, forminha, granulado }
}

async function emails(request: APIRequestContext): Promise<{ to: string[]; subject: string }[]> {
  return (await request.get(`${MERCADO_PAGO_FALSO}/__teste/emails`)).json()
}

async function abrir(page: Page, numero: number) {
  await page.goto(`/pedidos/${numero}`)
  await expect(page.getByRole("heading", { name: `Pedido nº ${numero}`, level: 1 })).toBeVisible()
}

const pronto = (page: Page) => page.getByRole("button", { name: "Pronto para retirar · avisar o cliente" })

test("a funcionária separa, avisa o cliente e entrega no balcão", async ({ page, request }) => {
  const { pedido } = await pedidoDeDois()
  await entrar(page, FUNC.email, FUNC.senha)
  await expect(page.getByRole("heading", { name: "Início" })).toBeVisible()
  await abrir(page, pedido.numero)

  await expect(pronto(page)).toBeDisabled()
  await expect(page.getByRole("button", { name: "Faltou" })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Cancelar e devolver" })).toHaveCount(0)
  await page.getByLabel("Separado: Forminha de papel").check()
  await expect(page.getByText("1 de 2 separados")).toBeVisible()
  await page.getByLabel("Separado: Granulado colorido").check()
  await expect(page.getByText("2 de 2 separados")).toBeVisible()
  await pronto(page).click()
  await expect(page.getByText("Cliente avisado.").filter({ visible: true })).toBeVisible()
  await expect(page.getByText("Pronto", { exact: true }).filter({ visible: true })).toBeVisible()
  expect((await emails(request)).filter((e) => e.subject === `Pedido nº ${pedido.numero} pronto para retirar`)).toEqual([
    expect.objectContaining({ to: ["ana@exemplo.test"] }),
  ])

  await page.getByRole("button", { name: "Entregar" }).click()
  await expect(page.getByText("o nome de quem vai retirar: Ana Teste")).toBeVisible()
  await page.getByRole("button", { name: "Confirmar entrega" }).click()
  // A mensagem some com o botão (o pedido mudou de situação): confere a situação nova.
  await expect(page.getByText("Retirado", { exact: true }).filter({ visible: true })).toBeVisible()
  await page.goto("/pedidos?aba=retirados")
  await expect(page.getByRole("table", { name: "Pedidos" })).toContainText(`nº ${pedido.numero}`)
})

test("o administrador marca o que faltou: devolve só o item, avisa e lista para conferir", async ({ page, request }) => {
  const { pedido } = await pedidoDeDois()
  await entrarComoAdministrador(page, DONA)
  await abrir(page, pedido.numero)

  await page.getByRole("listitem").filter({ hasText: "Granulado colorido" }).getByRole("button", { name: "Faltou" }).click()
  await expect(page.getByText("Faltou Granulado colorido? O cliente recebe R$ 9,90 de volta")).toBeVisible()
  await page.getByRole("button", { name: "Confirmar falta" }).click()
  await expect(page.getByText("Falta registrada.").filter({ visible: true })).toBeVisible()
  await expect(page.getByText(/Faltou · R\$\s9,90 devolvidos/).filter({ visible: true })).toBeVisible()
  const devolucoes = (await (await request.get(`${MERCADO_PAGO_FALSO}/__teste/devolucoes-com-valor`)).json()) as { valor: number | null }[]
  expect(devolucoes).toEqual([expect.objectContaining({ valor: 9.9 })])
  expect((await emails(request)).some((e) => e.subject === `Pedido nº ${pedido.numero}: não deu para separar`)).toBe(true)

  // O cliente vê, na página dele, o que faltou e que o valor voltou.
  await page.goto(`/pedido/${pedido.codigo}`)
  await expect(page.getByText(/Faltou · R\$\s9,90 devolvidos/).filter({ visible: true })).toBeVisible()

  await page.goto("/pedidos/faltas")
  await expect(page.getByRole("table", { name: "Faltas" })).toContainText("Granulado colorido")
  await page.getByRole("button", { name: "Conferido" }).click()
  await expect(page.getByText("Nenhuma falta para conferir.")).toBeVisible()
})

test("cancelar e devolver pede o motivo, devolve o dinheiro e o estoque", async ({ page, request }) => {
  const { pedido, forminha } = await pedidoDeDois()
  await entrarComoAdministrador(page, DONA)
  await abrir(page, pedido.numero)
  expect(await saldoDaVariacaoTeste(forminha.variacaoId)).toBe(9)

  await page.getByRole("button", { name: "Cancelar e devolver" }).click()
  await page.getByRole("button", { name: /^Cancelar e devolver R\$/ }).click()
  await expect(page.getByText("Informe o motivo do cancelamento.").filter({ visible: true })).toBeVisible()
  await page.getByLabel("Motivo").fill("O cliente desistiu")
  await page.getByRole("button", { name: /^Cancelar e devolver R\$\s24,90$/ }).click()
  await expect(page.getByText("Cancelado", { exact: true }).filter({ visible: true })).toBeVisible()
  expect(await saldoDaVariacaoTeste(forminha.variacaoId)).toBe(10)
  const devolucoes = (await (await request.get(`${MERCADO_PAGO_FALSO}/__teste/devolucoes-com-valor`)).json()) as { valor: number | null }[]
  expect(devolucoes).toEqual([expect.objectContaining({ valor: 24.9 })])
  expect((await emails(request)).some((e) => e.subject === `Pedido nº ${pedido.numero} cancelado`)).toBe(true)
})

test("com o Resend fora do ar, o pedido fica pronto e o e-mail sai depois, uma vez só", async ({ page, request }) => {
  const { pedido } = await pedidoDeDois()
  await request.post(`${MERCADO_PAGO_FALSO}/__teste/emails-falham`, { data: { falhar: true } })
  await entrar(page, FUNC.email, FUNC.senha)
  await expect(page.getByRole("heading", { name: "Início" })).toBeVisible()
  await abrir(page, pedido.numero)
  await page.getByLabel("Separado: Forminha de papel").check()
  await page.getByLabel("Separado: Granulado colorido").check()
  await expect(page.getByText("2 de 2 separados")).toBeVisible()
  await pronto(page).click()
  await expect(page.getByText("Cliente avisado.").filter({ visible: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText(/E-mail ao cliente pendente/).filter({ visible: true })).toBeVisible()

  await request.post(`${MERCADO_PAGO_FALSO}/__teste/emails-falham`, { data: { falhar: false } })
  await page.reload()
  await expect(page.getByText(/E-mail ao cliente pendente/)).toHaveCount(0)
  await page.reload()
  expect((await emails(request)).filter((e) => e.subject === `Pedido nº ${pedido.numero} pronto para retirar`)).toHaveLength(1)
})

test("devolução parcial recusada fica pendente e sai quando o pedido é aberto de novo", async ({ page, request }) => {
  const { pedido } = await pedidoDeDois()
  await request.post(`${MERCADO_PAGO_FALSO}/__teste/devolucoes-falham`, { data: { falhar: true } })
  await entrarComoAdministrador(page, DONA)
  await abrir(page, pedido.numero)
  await page.getByRole("listitem").filter({ hasText: "Granulado colorido" }).getByRole("button", { name: "Faltou" }).click()
  await page.getByRole("button", { name: "Confirmar falta" }).click()
  await expect(page.getByText("Falta registrada.").filter({ visible: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText(/Devolução pendente/).filter({ visible: true })).toBeVisible()

  await request.post(`${MERCADO_PAGO_FALSO}/__teste/devolucoes-falham`, { data: { falhar: false } })
  await page.reload()
  await expect(page.getByText(/Faltou · R\$\s9,90 devolvidos/).filter({ visible: true })).toBeVisible()
  await expect(page.getByText(/Devolução pendente/)).toHaveCount(0)
})
