import { expect, test } from "@playwright/test"

import {
  criarEstoqueTeste,
  criarFotosTeste,
  criarUsuarioTeste,
  definirDadosDaLojaTeste,
  limparCatalogo,
  limparUsuarios,
  prepararProdutoCompleto,
  restaurarConfiguracoes,
} from "./apoio/supabase"

let dona = ""

test.beforeEach(async () => {
  await limparUsuarios()
  await limparCatalogo()
  await restaurarConfiguracoes()
  dona = await criarUsuarioTeste({ email: "dona@loja.test", senha: "SenhaDona123", nome: "Dona", papel: "administrador" })
})

test("a página inicial mostra a vitrine, as seções e os mais pedidos", async ({ page }) => {
  const { produtoId, variacaoId } = await prepararProdutoCompleto({ nome: "Forminha de papel nº 4", categoria: "Confeitaria" })
  await criarFotosTeste(produtoId, 1)
  await criarEstoqueTeste(variacaoId, { quantidade: 10, custo: 0.05, usuarioId: dona })
  await definirDadosDaLojaTeste({ endereco: "Rua das Festas, 100 - Centro" })

  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Tudo para sua festa em um só lugar." })).toBeVisible()
  await expect(page.getByText("Site de teste: os produtos e preços não são reais")).toBeVisible()
  await expect(page.getByRole("list", { name: "Seções da loja" }).getByRole("link", { name: /Confeitaria/ })).toBeVisible()
  await expect(page.getByRole("list", { name: "Os mais pedidos" }).getByText("Forminha de papel nº 4")).toBeVisible()
  await expect(page.getByText("Rua das Festas, 100 - Centro").filter({ visible: true })).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
})

test("sem endereço em Configurações, a parte Passe na loja não aparece", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Tudo para sua festa em um só lugar." })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Passe na loja" })).toHaveCount(0)
})

test("o robots.txt bloqueia tudo e a equipe continua entrando por /entrar", async ({ page, request }) => {
  const robots = await request.get("/robots.txt")
  expect(await robots.text()).toContain("Disallow: /")
  await page.goto("/entrar")
  await expect(page.getByLabel("E-mail")).toBeVisible()
})
