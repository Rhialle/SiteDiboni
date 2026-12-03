import { expect, test, type Page } from "@playwright/test"

import {
  criarCategoriaTeste,
  criarUsuarioTeste,
  limparCatalogo,
  limparUsuarios,
  produtoNaLojaTeste,
  restaurarConfiguracoes,
} from "./apoio/supabase"

let dona = ""
let confeitaria = ""

test.beforeEach(async () => {
  await limparUsuarios()
  await limparCatalogo()
  await restaurarConfiguracoes()
  dona = await criarUsuarioTeste({ email: "dona@loja.test", senha: "SenhaDona123", nome: "Dona", papel: "administrador" })
  confeitaria = await criarCategoriaTeste("Confeitaria")
})

async function tresProdutos() {
  const forminhas = await criarCategoriaTeste("Forminhas", confeitaria)
  await produtoNaLojaTeste({ nome: "Forminha de papel", categoriaId: forminhas, precoCentavos: 250, estoque: 10, usuarioId: dona, forno: true })
  await produtoNaLojaTeste({ nome: "Granulado colorido", categoriaId: confeitaria, precoCentavos: 990, estoque: 5, usuarioId: dona })
  await produtoNaLojaTeste({ nome: "Corante azul", categoriaId: confeitaria, precoCentavos: 400, estoque: 0, usuarioId: dona })
}

async function abrirConfeitaria(page: Page) {
  await page.goto("/")
  await page.getByRole("list", { name: "Seções da loja" }).getByRole("link", { name: /Confeitaria/ }).click()
  await expect(page.getByRole("heading", { name: "Confeitaria", level: 1 })).toBeVisible()
}

const lista = (page: Page) => page.getByRole("list", { name: "Produtos de Confeitaria" }).getByRole("listitem")

test("a seção lista as subcategorias e os produtos, com o esgotado à vista; filtros e ordem", async ({ page }) => {
  await tresProdutos()
  await abrirConfeitaria(page)
  await expect(page.getByRole("navigation", { name: "Subcategorias" }).getByRole("link", { name: "Forminhas" })).toBeVisible()
  await expect(lista(page)).toHaveCount(3)
  await expect(lista(page).filter({ hasText: "Corante azul" }).getByText("Esgotado")).toBeVisible()

  const interruptor = page.getByRole("switch", { name: "Só o que tem na loja" }).filter({ visible: true })
  await expect(interruptor).toHaveAttribute("aria-checked", "false")
  await interruptor.click()
  await expect(lista(page)).toHaveCount(2)
  await expect(lista(page).filter({ hasText: "Corante azul" })).toHaveCount(0)

  await page.getByRole("checkbox", { name: "Vai ao forno" }).filter({ visible: true }).click()
  await expect(lista(page)).toHaveCount(1)
  await expect(lista(page).first()).toContainText("Forminha de papel")

  await abrirConfeitaria(page)
  await page.getByText("Ordem: mais pedidos").click()
  await page.getByRole("link", { name: "Menor preço" }).filter({ visible: true }).click()
  await expect(lista(page).first()).toContainText("Forminha de papel")
  await expect(lista(page).last()).toContainText("Granulado colorido")
})

test("com 30 produtos, mostra 24 e o botão Mostrar mais traz o resto", async ({ page }) => {
  for (let i = 1; i <= 30; i++) {
    await produtoNaLojaTeste({ nome: `Caixa ${String(i).padStart(2, "0")}`, categoriaId: confeitaria, precoCentavos: 100 + i, estoque: 3, usuarioId: dona })
  }
  await abrirConfeitaria(page)
  await expect(lista(page)).toHaveCount(24)
  await expect(page.getByText("Mostrando 24 de 30 produtos")).toBeVisible()
  await page.getByRole("link", { name: "Mostrar mais produtos" }).click()
  await expect(lista(page)).toHaveCount(30)
  await expect(page.getByRole("link", { name: "Mostrar mais produtos" })).toHaveCount(0)
})

test("no celular, os filtros abrem numa gaveta", async ({ page }) => {
  await tresProdutos()
  await page.setViewportSize({ width: 390, height: 844 })
  await abrirConfeitaria(page)
  await page.getByRole("button", { name: "Filtrar" }).click()
  const gaveta = page.getByRole("dialog", { name: "Filtrar" })
  await expect(gaveta).toBeVisible()
  await gaveta.getByRole("switch", { name: "Só o que tem na loja" }).click()
  await gaveta.getByRole("button", { name: "Ver 2 produtos" }).click()
  await expect(gaveta).toHaveCount(0)
  await expect(lista(page)).toHaveCount(2)
  await expect(page.getByRole("button", { name: "Filtrar · 1" })).toBeVisible()
})

test("seção que não existe mostra a página de não encontrada", async ({ page }) => {
  await page.goto("/secao/nao-existe-00000000")
  await expect(page.getByRole("heading", { name: "Seção não encontrada" })).toBeVisible()
})
