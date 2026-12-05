// Fase 3.4: o endereço oficial das páginas (A3) e o robots fechado fora da produção (A2).
import { expect, test } from "@playwright/test"

import { criarCategoriaTeste, criarUsuarioTeste, limparCatalogo, limparUsuarios, produtoNaLojaTeste, restaurarConfiguracoes } from "./apoio/supabase"

test.beforeEach(async () => {
  await limparUsuarios()
  await limparCatalogo()
  await restaurarConfiguracoes()
})

test("a página do produto declara o endereço oficial, mesmo aberta com outro nome", async ({ page }) => {
  const dona = await criarUsuarioTeste({ email: "dona@loja.test", senha: "SenhaDona123", nome: "Dona", papel: "administrador" })
  const confeitaria = await criarCategoriaTeste("Confeitaria")
  const forminha = await produtoNaLojaTeste({ nome: "Forminha de papel", categoriaId: confeitaria, precoCentavos: 1500, estoque: 5, usuarioId: dona })
  const prefixo = forminha.produtoId.slice(0, 8)

  await page.goto(`/produto/outro-nome-${prefixo}`)
  await expect(page.getByRole("heading", { name: "Forminha de papel", level: 1 })).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `http://localhost:3000/produto/forminha-de-papel-${prefixo}`)
})

test("fora da produção, o robots fecha tudo", async ({ request }) => {
  const texto = await (await request.get("/robots.txt")).text()
  expect(texto).toContain("Disallow: /")
  expect(texto).not.toContain("Allow:")
})
