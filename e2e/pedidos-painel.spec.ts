// Fase 3.3: a tela Pedidos (P3) e os avisos no Início (P4).
import { expect, test, type Page } from "@playwright/test"

import { pedidoPagoTeste, prontoHaDiasTeste } from "./apoio/banco"
import { limparMercadoPagoFalso } from "./apoio/loja"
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

async function tresPedidos() {
  const confeitaria = await criarCategoriaTeste("Confeitaria")
  const forminha = await produtoNaLojaTeste({ nome: "Forminha de papel", categoriaId: confeitaria, precoCentavos: 1500, estoque: 20, usuarioId: dona })
  await pedidoPagoTeste([{ formaId: forminha.formaId, quantidade: 1 }], 1500)
  await pedidoPagoTeste([{ formaId: forminha.formaId, quantidade: 2 }], 3000)
  const velho = await pedidoPagoTeste([{ formaId: forminha.formaId, quantidade: 1 }], 1500)
  await prontoHaDiasTeste(velho.id, 8)
}

const aba = (page: Page, nome: string) => page.getByRole("navigation", { name: "Abas dos pedidos" }).getByRole("link", { name: new RegExp(`^${nome}`) })

test("a funcionária vê os pedidos por aba, com os números", async ({ page }) => {
  await tresPedidos()
  await entrar(page, FUNC.email, FUNC.senha)
  await expect(page.getByRole("heading", { name: "Início" })).toBeVisible()
  await expect(page.getByText("2 pedido(s) do site para separar").filter({ visible: true })).toBeVisible()
  await expect(page.getByText("pedido(s) atrasado(s)")).toHaveCount(0)

  await page.getByRole("link", { name: "Pedidos" }).filter({ visible: true }).first().click()
  await expect(page.getByRole("heading", { name: "Pedidos", level: 1 })).toBeVisible()
  await expect(aba(page, "Para separar")).toContainText("2")
  await expect(aba(page, "Prontos")).toContainText("0")
  await expect(aba(page, "Atrasados")).toContainText("1")
  const tabela = page.getByRole("table", { name: "Pedidos" })
  await expect(tabela.getByRole("row")).toHaveCount(3)
  await expect(tabela.getByRole("link", { name: "Separar" })).toHaveCount(2)

  await aba(page, "Atrasados").click()
  await expect(page.getByRole("table", { name: "Pedidos" }).getByText("Atrasado")).toBeVisible()
})

test("o administrador vê o aviso de atrasado no Início", async ({ page }) => {
  await tresPedidos()
  await entrarComoAdministrador(page, DONA)
  await expect(page.getByText("1 pedido(s) atrasado(s)").filter({ visible: true })).toBeVisible()
})
