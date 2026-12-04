// Fase 3.2: passos comuns da compra no site, com o Mercado Pago de mentira.
import { expect, type APIRequestContext, type Page } from "@playwright/test"

export const MERCADO_PAGO_FALSO = "http://localhost:3005"

export async function limparMercadoPagoFalso(request: APIRequestContext): Promise<void> {
  await request.post(`${MERCADO_PAGO_FALSO}/__teste/limpar`)
}

export async function sacolaCom(page: Page, itens: { formaId: string; quantidade: number }[] | string, destino = "/sacola") {
  await page.goto("/")
  await page.evaluate((texto) => window.localStorage.setItem("diboni-sacola", texto), typeof itens === "string" ? itens : JSON.stringify(itens))
  await page.goto(destino)
}

export async function preencherDados(page: Page, dados: { cpf?: string; meio?: "Pix" | "Cartão de crédito" } = {}) {
  await expect(page.getByRole("heading", { name: "Seus dados e pagamento", level: 1 })).toBeVisible()
  await page.getByLabel("Nome completo").fill("Ana Teste")
  await page.getByLabel("E-mail").fill("ana@exemplo.test")
  await page.getByLabel("Celular").fill("(11) 98765-4321")
  await page.getByLabel("CPF").fill(dados.cpf ?? "529.982.247-25")
  await page.getByRole("radio", { name: new RegExp(dados.meio ?? "Pix") }).check()
  await page.getByRole("checkbox").check()
}

export async function irAoPagamento(page: Page, itens: { formaId: string; quantidade: number }[], meio: "Pix" | "Cartão de crédito" = "Pix") {
  await sacolaCom(page, itens, "/sacola/dados")
  await preencherDados(page, { meio })
  await page.getByRole("button", { name: /^Pagar R\$/ }).click()
  await expect(page.getByRole("heading", { name: "Mercado Pago de mentira" })).toBeVisible()
}
