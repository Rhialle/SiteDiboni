import { expect, test } from "@playwright/test"

import { campo, entrarComoAdministrador } from "./apoio/navegador"
import {
  criarUsuarioTeste,
  lerConfiguracoes,
  limparUsuarios,
  restaurarConfiguracoes,
  type DadosUsuarioTeste,
} from "./apoio/supabase"

const DONA: DadosUsuarioTeste = {
  email: "dona@loja.test",
  senha: "SenhaDona123",
  nome: "Dona",
  papel: "administrador",
}

test.beforeEach(async ({ page }) => {
  await limparUsuarios()
  await restaurarConfiguracoes()
  await criarUsuarioTeste(DONA)
  await entrarComoAdministrador(page, DONA)
  await page.getByRole("link", { name: "Configurações" }).click()
  await expect(page.getByRole("heading", { name: "Configurações" })).toBeVisible()
})

test("dados da loja e validade mínima do site são salvos", async ({ page }) => {
  await expect(campo(page, "Validade mínima para o site (dias)")).toHaveValue("30")
  await campo(page, "Validade mínima para o site (dias)").fill("45")
  await campo(page, "Endereço da loja").fill("Rua das Festas, 100 - Centro")
  await campo(page, "Horário de funcionamento").fill("Segunda a sábado, das 8h às 18h")
  await campo(page, "Telefone ou WhatsApp").fill("(11) 3333-4444")
  await campo(page, "Razão social").fill("Di Boni Embalagens Ltda")
  await page.getByRole("button", { name: "Salvar" }).click()
  await expect(page.getByText("Configurações salvas.")).toBeVisible()

  await page.reload()
  await expect(campo(page, "Validade mínima para o site (dias)")).toHaveValue("45")
  await expect(campo(page, "Endereço da loja")).toHaveValue("Rua das Festas, 100 - Centro")
  await expect(campo(page, "Horário de funcionamento")).toHaveValue("Segunda a sábado, das 8h às 18h")
  await expect(campo(page, "Telefone ou WhatsApp")).toHaveValue("(11) 3333-4444")
  await expect(campo(page, "Razão social")).toHaveValue("Di Boni Embalagens Ltda")
  const salvas = await lerConfiguracoes()
  expect(salvas.dias_validade_minima_site).toBe(45)
})

test("CNPJ com máscara é salvo e reaparece formatado", async ({ page }) => {
  await campo(page, "CNPJ da loja").fill("11.222.333/0001-81")
  await page.getByRole("button", { name: "Salvar" }).click()
  await expect(page.getByText("Configurações salvas.")).toBeVisible()

  await page.reload()
  await expect(campo(page, "CNPJ da loja")).toHaveValue("11.222.333/0001-81")
  expect((await lerConfiguracoes()).cnpj_loja).toBe("11222333000181")
})

test("CNPJ alfanumérico digitado em minúsculas é salvo em maiúsculas e reaparece formatado", async ({ page }) => {
  await campo(page, "CNPJ da loja").fill("12.abc.345/01de-35")
  await page.getByRole("button", { name: "Salvar" }).click()
  await expect(page.getByText("Configurações salvas.")).toBeVisible()

  await page.reload()
  await expect(campo(page, "CNPJ da loja")).toHaveValue("12.ABC.345/01DE-35")
  expect((await lerConfiguracoes()).cnpj_loja).toBe("12ABC34501DE35")
})

test("CNPJ inválido mostra a mensagem e não salva", async ({ page }) => {
  await campo(page, "CNPJ da loja").fill("11.222.333/0001-82")
  await page.getByRole("button", { name: "Salvar" }).click()
  await expect(page.getByText("CNPJ inválido.")).toBeVisible()

  await page.reload()
  await expect(campo(page, "CNPJ da loja")).toHaveValue("")
  expect((await lerConfiguracoes()).cnpj_loja).toBeNull()
})

test("limite de ajuste em reais é salvo em centavos", async ({ page }) => {
  await campo(page, "Limite de ajuste (R$)").fill("80,00")
  await page.getByRole("button", { name: "Salvar" }).click()
  await expect(page.getByText("Configurações salvas.")).toBeVisible()

  await page.reload()
  await expect(page.getByText("R$ 80,00")).toBeVisible()
  expect((await lerConfiguracoes()).limite_ajuste_centavos).toBe(8000)
})
