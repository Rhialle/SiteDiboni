import { expect, test } from "@playwright/test"

import {
  criarCategoriaTeste,
  criarUsuarioTeste,
  definirDadosDaLojaTeste,
  limparCatalogo,
  limparUsuarios,
  produtoNaLojaTeste,
  restaurarConfiguracoes,
} from "./apoio/supabase"

test.beforeEach(async () => {
  await limparUsuarios()
  await limparCatalogo()
  await restaurarConfiguracoes()
  const dona = await criarUsuarioTeste({ email: "dona@loja.test", senha: "SenhaDona123", nome: "Dona", papel: "administrador" })
  const confeitaria = await criarCategoriaTeste("Confeitaria")
  await produtoNaLojaTeste({ nome: "Forminha de papel nº 4", categoriaId: confeitaria, precoCentavos: 1500, estoque: 200, usuarioId: dona, forma: { nome: "Pacote com 100", fator: 100 } })
  await produtoNaLojaTeste({ nome: "Granulado colorido", categoriaId: confeitaria, precoCentavos: 990, estoque: 5, usuarioId: dona })
})

test("digitar no topo mostra sugestões; as setas e o Enter abrem o produto; Esc fecha", async ({ page }) => {
  await page.goto("/")
  const campo = page.getByRole("combobox", { name: "Buscar no site" })
  await campo.fill("form")
  const sugestoes = page.getByRole("listbox", { name: "Sugestões" })
  await expect(sugestoes.getByRole("option").filter({ hasText: "Forminha de papel nº 4" })).toBeVisible()
  await expect(sugestoes.getByText("Form", { exact: true })).toBeVisible()
  await expect(sugestoes.getByText(/R\$\s15,00/)).toBeVisible()
  await expect(sugestoes.getByText("Ver os 1 resultados de “form”")).toBeVisible()

  await campo.press("Escape")
  await expect(sugestoes).toHaveCount(0)

  await campo.fill("forminha")
  await expect(sugestoes.getByRole("option").first()).toContainText("Forminha de papel nº 4")
  await campo.press("ArrowDown")
  await campo.press("Enter")
  await expect(page).toHaveURL(/\/produto\//)
  await expect(page.getByRole("heading", { name: "Forminha de papel nº 4", level: 1, exact: true })).toBeVisible()
})

test("busca com erro de digitação acha o produto", async ({ page }) => {
  await page.goto("/busca?q=granuado")
  await expect(page.getByRole("list", { name: "Resultados da busca" }).getByText("Granulado colorido")).toBeVisible()
})

test("busca sem resultado mostra as saídas: palavra só, seções, contato e os mais pedidos", async ({ page }) => {
  await definirDadosDaLojaTeste({ contato: "(11) 3333-4444" })
  await page.goto("/busca?q=vela%20número%207")
  await expect(page.getByRole("heading", { name: "Não achamos “vela número 7”" })).toBeVisible()
  await expect(page.getByRole("link", { name: "vela", exact: true })).toBeVisible()
  await expect(page.getByRole("link", { name: "Confeitaria" })).toBeVisible()
  await expect(page.getByText("Fale com a loja: (11) 3333-4444.", { exact: false }).filter({ visible: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Enquanto isso, os mais pedidos" })).toBeVisible()
})

test("busca com caracteres especiais não quebra a página", async ({ page }) => {
  await page.goto("/busca?q=%25")
  await expect(page.getByRole("heading", { name: "Não achamos “%”" })).toBeVisible()
})
