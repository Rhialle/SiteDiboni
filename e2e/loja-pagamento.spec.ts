// Fase 3.2: seus dados e pagar (S5 a S9), com o Mercado Pago de mentira.
import { expect, test } from "@playwright/test"

import { pedidosTeste } from "./apoio/banco"
import { irAoPagamento, limparMercadoPagoFalso, preencherDados, sacolaCom } from "./apoio/loja"
import {
  criarCategoriaTeste,
  criarUsuarioTeste,
  definirDadosDaLojaTeste,
  limparCatalogo,
  limparUsuarios,
  mudarPrecoFormaTeste,
  produtoNaLojaTeste,
  restaurarConfiguracoes,
} from "./apoio/supabase"

let dona = ""
let confeitaria = ""

test.beforeEach(async ({ request }) => {
  await limparMercadoPagoFalso(request)
  await limparUsuarios()
  await limparCatalogo()
  await restaurarConfiguracoes()
  dona = await criarUsuarioTeste({ email: "dona@loja.test", senha: "SenhaDona123", nome: "Dona", papel: "administrador" })
  confeitaria = await criarCategoriaTeste("Confeitaria")
})

test("CPF inválido para no formulário, sem criar pedido", async ({ page }) => {
  const forminha = await produtoNaLojaTeste({ nome: "Forminha de papel", categoriaId: confeitaria, precoCentavos: 1500, estoque: 10, usuarioId: dona })

  await sacolaCom(page, [{ formaId: forminha.formaId, quantidade: 2 }], "/sacola/dados")
  await preencherDados(page, { cpf: "111.111.111-11" })
  await page.getByRole("button", { name: "Pagar R$ 30,00 com Pix" }).click()
  await expect(page.getByText("Confira o CPF.")).toBeVisible()
  expect(await pedidosTeste()).toEqual([])
})

test("dados certos e Pix: o pedido nasce aguardando e o cliente vai ao Mercado Pago", async ({ page }) => {
  const forminha = await produtoNaLojaTeste({ nome: "Forminha de papel", categoriaId: confeitaria, precoCentavos: 1500, estoque: 10, usuarioId: dona })

  await irAoPagamento(page, [{ formaId: forminha.formaId, quantidade: 2 }])
  await expect(page.getByRole("button", { name: "Aprovar com Pix" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Aprovar com cartão" })).toHaveCount(0)
  await expect(page.getByText("Pedido nº 1001 na Di Boni: R$ 30.00")).toBeVisible()
  expect(await pedidosTeste()).toMatchObject([{ numero: 1001, situacao: "aguardando_pagamento", total_centavos: 3000 }])
})

test("o preço mudou entre a sacola e o pagar: volta para a sacola com o preço novo", async ({ page }) => {
  const forminha = await produtoNaLojaTeste({ nome: "Forminha de papel", categoriaId: confeitaria, precoCentavos: 1500, estoque: 10, usuarioId: dona })

  await sacolaCom(page, [{ formaId: forminha.formaId, quantidade: 2 }], "/sacola/dados")
  await preencherDados(page)
  await mudarPrecoFormaTeste(forminha.formaId, 1700)
  await page.getByRole("button", { name: "Pagar R$ 30,00 com Pix" }).click()

  await expect(page).toHaveURL(/\/sacola\?aviso=precos/)
  await expect(page.getByRole("alert").filter({ hasText: "Os preços mudaram: confira a sacola." })).toBeVisible()
  await expect(page.getByRole("listitem", { name: "Forminha de papel" })).toContainText("R$ 34,00")
  expect(await pedidosTeste()).toEqual([])
})

test("a política de privacidade abre pelo link do aceite e mostra quem cuida dos dados", async ({ page }) => {
  const forminha = await produtoNaLojaTeste({ nome: "Forminha de papel", categoriaId: confeitaria, precoCentavos: 1500, estoque: 10, usuarioId: dona })
  await definirDadosDaLojaTeste({ razaoSocial: "Di Boni Embalagens Ltda", cnpj: "11222333000181", contato: "(11) 3333-4444" })

  await sacolaCom(page, [{ formaId: forminha.formaId, quantidade: 1 }], "/sacola/dados")
  await expect(page.getByRole("link", { name: "política de privacidade" })).toHaveAttribute("href", "/privacidade")
  await page.goto("/privacidade")
  await expect(page.getByRole("heading", { name: "Política de privacidade", level: 1 })).toBeVisible()
  await expect(page.getByText(/Di Boni Embalagens Ltda, CNPJ 11\.222\.333\/0001-81/).filter({ visible: true })).toBeVisible()
  await expect(page.getByText("Texto provisório")).toHaveCount(0)
})

test("sem razão social nem CNPJ, a política mostra Di Boni", async ({ page }) => {
  await page.goto("/privacidade")
  await expect(page.getByRole("heading", { name: "Quem cuida dos seus dados" })).toBeVisible()
  await expect(page.getByText(/^A Di Boni é quem cuida/).filter({ visible: true })).toBeVisible()
  await expect(page.getByText(/CNPJ/)).toHaveCount(0)
})
