// Fase 3.2: a sacola (S1 a S4). Fica no navegador; preço e disponibilidade vêm sempre do banco.
import { expect, test, type Page } from "@playwright/test"

import { movimentarTeste } from "./apoio/banco"
import {
  criarCategoriaTeste,
  criarFaixaTeste,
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

async function abrirProduto(page: Page, nome: string) {
  await page.goto(`/busca?q=${encodeURIComponent(nome)}`)
  await page.getByRole("list", { name: "Resultados da busca" }).getByRole("link", { name: new RegExp(nome) }).first().click()
  await expect(page.getByRole("heading", { name: nome, level: 1, exact: true })).toBeVisible()
}

async function sacolaCom(page: Page, itens: { formaId: string; quantidade: number }[] | string) {
  await page.goto("/")
  await page.evaluate((texto) => window.localStorage.setItem("diboni-sacola", texto), typeof itens === "string" ? itens : JSON.stringify(itens))
  await page.goto("/sacola")
}

function linha(page: Page, nome: string) {
  return page.getByRole("list", { name: "Produtos na sacola" }).getByRole("listitem", { name: nome })
}

test("pôr na sacola pela página do produto e ver o número no topo", async ({ page }) => {
  await produtoNaLojaTeste({ nome: "Forminha de papel", categoriaId: confeitaria, precoCentavos: 1500, estoque: 50, usuarioId: dona })

  await abrirProduto(page, "Forminha de papel")
  await page.getByRole("button", { name: "Aumentar" }).click()
  await page.getByRole("button", { name: "Pôr na sacola" }).click()
  await expect(page.getByRole("status").filter({ hasText: "Na sacola!" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Sacola, 2 itens" }).filter({ visible: true })).toBeVisible()

  await page.getByRole("link", { name: "Ver a sacola" }).click()
  await expect(page.getByRole("heading", { name: "Sua sacola", level: 1 })).toBeVisible()
  await expect(linha(page, "Forminha de papel")).toContainText("R$ 30,00")
})

test("na sacola, a dica da faixa e o preço que cai ao chegar nela; tirar esvazia", async ({ page }) => {
  const forminha = await produtoNaLojaTeste({ nome: "Forminha de papel", categoriaId: confeitaria, precoCentavos: 1500, estoque: 50, usuarioId: dona })
  await criarFaixaTeste(forminha.formaId, 5, 1350)

  await sacolaCom(page, [{ formaId: forminha.formaId, quantidade: 4 }])
  const item = linha(page, "Forminha de papel")
  await expect(item).toContainText("Leve mais 1 e cada um sai por R$ 13,50")
  await expect(item).toContainText("R$ 60,00")

  await item.getByRole("button", { name: "Aumentar" }).click()
  await expect(item).toContainText("R$ 67,50")
  await expect(item).toContainText("R$ 13,50 cada")
  await expect(page.getByRole("link", { name: "Continuar", exact: true })).toBeVisible()

  await item.getByRole("button", { name: "Tirar da sacola" }).click()
  await expect(page.getByRole("heading", { name: "Sacola vazia" })).toBeVisible()
})

test("item que acabou na loja só pode ser tirado, e a sacola não segue", async ({ page }) => {
  const copo = await produtoNaLojaTeste({ nome: "Copo descartável", categoriaId: confeitaria, precoCentavos: 890, estoque: 3, usuarioId: dona })
  await movimentarTeste({ variacaoId: copo.variacaoId, tipo: "perda_avaria", quantidade: -3, motivo: "acabou", usuarioId: dona })

  await sacolaCom(page, [{ formaId: copo.formaId, quantidade: 1 }])
  const item = linha(page, "Copo descartável")
  await expect(item).toContainText("Acabou na loja")
  await expect(item.getByRole("button", { name: "Aumentar" })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Continuar", exact: true })).toBeDisabled()
})

test("quantidade maior que a loja tem avisa sem dizer quanto tem", async ({ page }) => {
  const pote = await produtoNaLojaTeste({ nome: "Pote redondo", categoriaId: confeitaria, precoCentavos: 300, estoque: 2, usuarioId: dona })

  await sacolaCom(page, [{ formaId: pote.formaId, quantidade: 3 }])
  const item = linha(page, "Pote redondo")
  await expect(item).toContainText("Não temos essa quantidade agora")
  await expect(item).not.toContainText(/temos 2|só 2|restam/i)
  await expect(page.getByRole("button", { name: "Continuar", exact: true })).toBeDisabled()
})

test("sacola guardada estragada vira sacola vazia, sem erro", async ({ page }) => {
  await sacolaCom(page, "{oi")
  await expect(page.getByRole("heading", { name: "Sacola vazia" })).toBeVisible()
})

test("produto esgotado não tem Pôr na sacola", async ({ page }) => {
  await produtoNaLojaTeste({ nome: "Caixa de bolo", categoriaId: confeitaria, precoCentavos: 450, estoque: 0, usuarioId: dona })

  await abrirProduto(page, "Caixa de bolo")
  await expect(page.getByText("Esgotado").filter({ visible: true }).first()).toBeVisible()
  await expect(page.getByRole("button", { name: "Pôr na sacola" })).toHaveCount(0)
})
