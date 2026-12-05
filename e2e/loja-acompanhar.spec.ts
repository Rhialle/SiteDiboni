// Fase 3.3: o cliente acompanha o pedido (P20, P21).
import { expect, test, type Page } from "@playwright/test"

import { pedidoPagoTeste, prontoHaDiasTeste, situacaoDoPedidoTeste } from "./apoio/banco"
import { limparMercadoPagoFalso } from "./apoio/loja"
import { criarCategoriaTeste, criarUsuarioTeste, limparCatalogo, limparUsuarios, produtoNaLojaTeste, restaurarConfiguracoes } from "./apoio/supabase"

let pedido = { id: 0, numero: 0, codigo: "" }

test.beforeEach(async ({ request }) => {
  await limparMercadoPagoFalso(request)
  await limparUsuarios()
  await limparCatalogo()
  await restaurarConfiguracoes()
  const dona = await criarUsuarioTeste({ email: "dona@loja.test", senha: "SenhaDona123", nome: "Dona", papel: "administrador" })
  const confeitaria = await criarCategoriaTeste("Confeitaria")
  const forminha = await produtoNaLojaTeste({ nome: "Forminha de papel", categoriaId: confeitaria, precoCentavos: 1500, estoque: 10, usuarioId: dona })
  pedido = await pedidoPagoTeste([{ formaId: forminha.formaId, quantidade: 1 }], 1500)
})

const titulo = (page: Page, texto: string) => page.getByRole("heading", { name: texto, level: 1 }).filter({ visible: true })

test("procurar pelo número e e-mail abre o pedido; dados errados dão a mesma resposta", async ({ page }) => {
  await page.goto("/pedido")
  await page.getByLabel("Número do pedido").fill(String(pedido.numero))
  await page.getByLabel("E-mail da compra").fill(" ANA@exemplo.test ")
  await page.getByRole("button", { name: "Ver meu pedido" }).click()
  await expect(titulo(page, "Pedido pago!")).toBeVisible()
  await expect(page.getByText(/Mandamos a confirmação para o seu e-mail/).filter({ visible: true })).toBeVisible()

  await page.goto("/pedido")
  await page.getByLabel("Número do pedido").fill("999999")
  await page.getByLabel("E-mail da compra").fill("ana@exemplo.test")
  await page.getByRole("button", { name: "Ver meu pedido" }).click()
  await expect(page.getByRole("alert").filter({ hasText: "Não achamos um pedido com esse número e e-mail." })).toBeVisible()
})

test("pronto: a página mostra Pronto para retirar com a faixa em Pronto", async ({ page }) => {
  await prontoHaDiasTeste(pedido.id, 0)
  await page.goto(`/pedido/${pedido.codigo}`)
  await expect(titulo(page, "Pronto para retirar!")).toBeVisible()
  await expect(page.getByRole("list", { name: "Situação do pedido" }).filter({ visible: true }).locator('[aria-current="step"]')).toHaveText(/Pronto/)
})

test("retirado e cancelado", async ({ page }) => {
  await situacaoDoPedidoTeste(pedido.id, "retirado")
  await page.goto(`/pedido/${pedido.codigo}`)
  await expect(titulo(page, "Pedido retirado")).toBeVisible()

  await situacaoDoPedidoTeste(pedido.id, "cancelado", "O cliente desistiu")
  await page.goto(`/pedido/${pedido.codigo}`)
  await expect(titulo(page, "Pedido cancelado")).toBeVisible()
  await expect(page.getByText(/O cliente desistiu/).filter({ visible: true })).toBeVisible()
  await expect(page.getByText(/Devolvemos/).filter({ visible: true })).toBeVisible()
})

test("o rodapé da loja leva ao Acompanhar pedido", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("navigation", { name: "Rodapé" }).getByRole("link", { name: "Acompanhar pedido" }).click()
  await expect(titulo(page, "Acompanhar pedido")).toBeVisible()
})

test("depois de 10 tentativas em 10 minutos, o Acompanhar pedido pede para esperar", async ({ page }) => {
  await page.goto("/pedido")
  for (let i = 0; i < 10; i++) {
    await page.getByLabel("Número do pedido").fill("999999")
    await page.getByLabel("E-mail da compra").fill("ninguem@exemplo.test")
    // Espera a resposta de cada tentativa: a mensagem da anterior continua na tela.
    await Promise.all([
      page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/pedido")),
      page.getByRole("button", { name: "Ver meu pedido" }).click(),
    ])
    await expect(page.getByRole("button", { name: "Ver meu pedido" })).toBeEnabled()
  }
  await page.getByLabel("Número do pedido").fill(String(pedido.numero))
  await page.getByLabel("E-mail da compra").fill("ana@exemplo.test")
  await page.getByRole("button", { name: "Ver meu pedido" }).click()
  await expect(page.getByRole("alert").filter({ hasText: "Muitas tentativas. Espere alguns minutos e tente de novo." })).toBeVisible()
})
