import { expect, test, type Page } from "@playwright/test"

import { campo, entrar, entrarComoAdministrador } from "./apoio/navegador"
import {
  apagarCategoriaTeste,
  codigoInternoDe,
  criarCategoriaTeste,
  criarFormaTeste,
  criarFotosTeste,
  criarProdutoTeste,
  criarUsuarioTeste,
  formasDoProduto,
  limparCatalogo,
  limparUsuarios,
  nomeDoProduto,
  prepararProdutoCompleto,
  type DadosUsuarioTeste,
} from "./apoio/supabase"

const DONA: DadosUsuarioTeste = {
  email: "dona@loja.test",
  senha: "SenhaDona123",
  nome: "Dona",
  papel: "administrador",
}
const FUNC: DadosUsuarioTeste = {
  email: "func@loja.test",
  senha: "SenhaFunc123",
  nome: "Func",
  papel: "funcionario",
}

async function abrirProdutoNovo(page: Page) {
  await entrarComoAdministrador(page, DONA)
  await page.goto("/produtos")
  await page.getByRole("link", { name: "Novo produto" }).click()
  await expect(page.getByRole("heading", { name: "Novo produto" })).toBeVisible()
}

test.beforeEach(async () => {
  await limparUsuarios()
  await limparCatalogo()
  await criarUsuarioTeste(DONA)
  await criarUsuarioTeste(FUNC)
})

test("administrador cria produto e cai na ficha com código interno e situação Incompleto", async ({ page }) => {
  await abrirProdutoNovo(page)
  await campo(page, "Nome").fill("Caixa para bolo")
  await page.getByRole("button", { name: "Criar produto" }).click()

  await expect(page).toHaveURL(/\/produtos\/[0-9a-f-]{36}$/)
  await expect(page.getByRole("heading", { name: "Caixa para bolo" })).toBeVisible()
  await expect(page.getByText(/^P\d{6}$/)).toBeVisible()
  // O selo fica no cabeçalho da ficha (a palavra também é uma opção do filtro da lista).
  await expect(page.locator("main header").getByText("Incompleto", { exact: true })).toBeVisible()
  await expect(
    page.getByText("Para ficar ativo falta: variação ativa com forma de venda, categoria, foto, NCM."),
  ).toBeVisible()
})

test("NCM com 7 dígitos mostra a mensagem", async ({ page }) => {
  await abrirProdutoNovo(page)
  await campo(page, "Nome").fill("Caixa para bolo")
  await campo(page, "NCM").fill("4819100")
  await page.getByRole("button", { name: "Criar produto" }).click()
  await expect(page.getByText("O NCM precisa ter 8 dígitos.")).toBeVisible()
})

test("código de barras inválido mostra a mensagem", async ({ page }) => {
  await abrirProdutoNovo(page)
  await campo(page, "Nome").fill("Caixa para bolo")
  await campo(page, "Código de barras").fill("4006381333932")
  await page.getByRole("button", { name: "Criar produto" }).click()
  await expect(page.getByText("Código de barras inválido.")).toBeVisible()
})

test("lista mostra situação e menor preço, e a busca acha pelo nome", async ({ page }) => {
  const caixa = await criarProdutoTeste({ nome: "Caixa para bolo" })
  await criarFormaTeste(caixa.variacaoId, { nome: "Pacote com 100", fator: 100, preco_centavos: 600 })
  await criarProdutoTeste({ nome: "Forminha nº 4" })

  await entrarComoAdministrador(page, DONA)
  await page.getByRole("link", { name: "Produtos" }).click()
  const linhaCaixa = page.getByRole("row").filter({ hasText: "Caixa para bolo" })
  await expect(linhaCaixa).toContainText("Incompleto")
  await expect(linhaCaixa).toContainText("R$ 6,00")
  await expect(page.getByRole("row").filter({ hasText: "Forminha nº 4" })).toBeVisible()

  await campo(page, "Buscar").fill("caixa")
  await page.getByRole("button", { name: "Buscar" }).click()
  await expect(page.getByRole("row").filter({ hasText: "Caixa para bolo" })).toBeVisible()
  await expect(page.getByRole("row").filter({ hasText: "Forminha nº 4" })).toHaveCount(0)
})

test("funcionária vê a lista sem o botão Novo produto", async ({ page }) => {
  await criarProdutoTeste({ nome: "Caixa para bolo" })
  await entrar(page, FUNC.email, FUNC.senha)
  await expect(page.getByRole("heading", { name: "Início" })).toBeVisible()
  await page.getByRole("link", { name: "Produtos" }).click()
  await expect(page.getByRole("row").filter({ hasText: "Caixa para bolo" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Novo produto" })).toHaveCount(0)
})

// --- Ficha do produto: variações, grade e formas de venda ---

async function abrirFicha(page: Page, produtoId: string, usuario: DadosUsuarioTeste = DONA) {
  if (usuario.papel === "administrador") await entrarComoAdministrador(page, usuario)
  else {
    await entrar(page, usuario.email, usuario.senha)
    await expect(page.getByRole("heading", { name: "Início" })).toBeVisible()
  }
  await page.goto(`/produtos/${produtoId}`)
}

function linhasDeVariacoes(page: Page) {
  return page.getByRole("table", { name: "Variações" }).locator("tbody tr")
}

test("grade Tamanho × Cor cria 6 variações e repetir não duplica", async ({ page }) => {
  const { produtoId } = await criarProdutoTeste({ nome: "Forminha" })
  await abrirFicha(page, produtoId)
  await campo(page, "Atributos da grade").fill("Tamanho: 4, 6, 12\nCor: marrom, branca")
  await page.getByRole("button", { name: "Gerar variações" }).click()
  await expect(page.getByText("6 variação(ões) criada(s).")).toBeVisible()
  await expect(linhasDeVariacoes(page)).toHaveCount(7)

  await page.getByRole("button", { name: "Gerar variações" }).click()
  await expect(page.getByText("Nenhuma variação nova: todas as combinações já existiam.")).toBeVisible()
  await expect(linhasDeVariacoes(page)).toHaveCount(7)
  await expect(linhasDeVariacoes(page).filter({ hasText: "12 branca" })).toHaveCount(1)
})

test("forma de venda com faixa mais barata; faixa fora de ordem é recusada", async ({ page }) => {
  const { produtoId } = await criarProdutoTeste({ nome: "Forminha" })
  await abrirFicha(page, produtoId)
  await campo(page, "Nome da forma").fill("Pacote com 100")
  await campo(page, "Quantidade na forma").fill("100")
  await campo(page, "Preço (R$)").fill("6,00")
  await page.getByRole("button", { name: "Adicionar forma" }).click()
  const forma = page.getByRole("group", { name: "Pacote com 100" })
  await expect(forma).toContainText("R$ 6,00")

  await campo(page, "A partir de").fill("10")
  await campo(page, "Preço da faixa (R$)").fill("5,40")
  await page.getByRole("button", { name: "Adicionar faixa" }).click()
  await expect(forma).toContainText("a partir de 10: R$ 5,40")

  await campo(page, "A partir de").fill("20")
  await campo(page, "Preço da faixa (R$)").fill("5,50")
  await page.getByRole("button", { name: "Adicionar faixa" }).click()
  await expect(
    page.getByText("O preço de cada faixa precisa ser menor que o preço normal e que o da faixa anterior."),
  ).toBeVisible()
})

test("produto por peso usa preço por kg", async ({ page }) => {
  const { produtoId } = await criarProdutoTeste({ nome: "Granulado", tipo_venda: "peso" })
  await abrirFicha(page, produtoId)
  await expect(page.getByRole("button", { name: "Adicionar forma" })).toHaveCount(0)
  await campo(page, "Preço por kg (R$)").fill("32,00")
  await page.getByRole("button", { name: "Salvar preço por kg" }).click()
  await expect(page.getByText("Alterações salvas.")).toBeVisible()
  await page.reload()
  await expect(campo(page, "Preço por kg (R$)")).toHaveValue("32,00")
})

test("produto por peso ganha porções fixas e avisa para conferir quando o kg muda", async ({ page }) => {
  const { produtoId } = await criarProdutoTeste({ nome: "Granulado", tipo_venda: "peso" })
  await abrirFicha(page, produtoId)
  await campo(page, "Preço por kg (R$)").fill("40,00")
  await page.getByRole("button", { name: "Salvar preço por kg" }).click()
  await expect(page.getByText("Alterações salvas.")).toBeVisible()

  await campo(page, "Nome da porção").fill("Porção de 100 g")
  await campo(page, "Gramas").fill("100")
  await campo(page, "Preço da porção (R$)").fill("4,90")
  await page.getByRole("button", { name: "Adicionar porção" }).click()
  const porcao = page.getByRole("group", { name: "Porção de 100 g" })
  await expect(porcao.getByText(/R\$\s4,90 · 100 g/)).toBeVisible()

  await campo(page, "Preço por kg (R$)").fill("42,00")
  await page.getByRole("button", { name: "Salvar preço por kg" }).click()
  await expect(page.getByText("O preço do kg mudou: confira o preço das porções.")).toBeVisible()

  await porcao.getByLabel("Novo preço (R$)", { exact: true }).fill("5,20")
  await porcao.getByRole("button", { name: "Salvar preço" }).click()
  await expect(porcao.getByText(/R\$\s5,20 · 100 g/)).toBeVisible()

  await porcao.getByRole("button", { name: "Inativar forma" }).click()
  await expect(porcao.getByText("(inativa)")).toBeVisible()
})

test("trocar para Por peso com forma Pacote com 100 é recusado", async ({ page }) => {
  const { produtoId, variacaoId } = await criarProdutoTeste({ nome: "Forminha" })
  await criarFormaTeste(variacaoId, { nome: "Pacote com 100", fator: 100, preco_centavos: 600 })
  await abrirFicha(page, produtoId)
  await campo(page, "Tipo de venda").selectOption("peso")
  await page.getByRole("button", { name: "Salvar dados" }).click()
  await expect(
    page.getByText("Não dá para mudar o tipo de venda: há formas de venda que não combinam com ele."),
  ).toBeVisible()
})

test("salvar a ficha com uma categoria que foi apagada não muda nada", async ({ page }) => {
  const temporaria = await criarCategoriaTeste("Temporária")
  const { produtoId } = await criarProdutoTeste({ nome: "Forminha" })
  await abrirFicha(page, produtoId)
  await campo(page, "Nome").fill("Forminha nº 4")
  await page.getByRole("checkbox", { name: "Temporária" }).check()
  await apagarCategoriaTeste(temporaria)

  await page.getByRole("button", { name: "Salvar dados" }).click()
  await expect(
    page.getByText("Algum item escolhido não existe mais. Recarregue a página e tente de novo."),
  ).toBeVisible()
  expect(await nomeDoProduto(produtoId)).toBe("Forminha")
})

test("outra aba mudou para Por peso: a forma por unidade desta aba é recusada", async ({ page, context }) => {
  const { produtoId } = await criarProdutoTeste({ nome: "Granulado" })
  await abrirFicha(page, produtoId)
  const outraAba = await context.newPage()
  await outraAba.goto(`/produtos/${produtoId}`)
  await campo(outraAba, "Tipo de venda").selectOption("peso")
  await outraAba.getByRole("button", { name: "Salvar dados" }).click()
  await expect(outraAba.getByText("Alterações salvas.")).toBeVisible()

  await campo(page, "Nome da forma").fill("Pacote com 100")
  await campo(page, "Quantidade na forma").fill("100")
  await campo(page, "Preço (R$)").fill("6,00")
  await page.getByRole("button", { name: "Adicionar forma" }).click()
  await expect(page.getByText("Produto vendido por peso só tem forma a granel.")).toBeVisible()
  expect(await formasDoProduto(produtoId)).toEqual([])
})

test("código de barras do pacote fica na forma; o da variação não pode ser repetido nela", async ({ page }) => {
  const { produtoId, variacaoId } = await criarProdutoTeste({ nome: "Forminha", variacao: { codigo_barras: "7891000000014" } })
  await criarFormaTeste(variacaoId, { nome: "Pacote com 100", fator: 100, preco_centavos: 1500 })
  await abrirFicha(page, produtoId)
  const forma = page.getByRole("group", { name: "Pacote com 100" })

  await forma.getByLabel("Código de barras da forma", { exact: true }).fill("7891000000014")
  await forma.getByRole("button", { name: "Salvar código" }).click()
  await expect(forma.getByText("Este código de barras já está em outra variação ou forma de venda.")).toBeVisible()

  await forma.getByLabel("Código de barras da forma", { exact: true }).fill("7891000000022")
  await forma.getByRole("button", { name: "Salvar código" }).click()
  await expect(forma.getByText("Código de barras inválido.")).toBeVisible()

  await forma.getByLabel("Código de barras da forma", { exact: true }).fill("7891000000021")
  await forma.getByRole("button", { name: "Salvar código" }).click()
  await page.reload()
  await expect(
    page.getByRole("group", { name: "Pacote com 100" }).getByLabel("Código de barras da forma", { exact: true }),
  ).toHaveValue("7891000000021")
})

test("código de barras repetido em outra variação mostra a mensagem", async ({ page }) => {
  await criarProdutoTeste({ nome: "Caixa", variacao: { codigo_barras: "4006381333931" } })
  const { produtoId } = await criarProdutoTeste({ nome: "Tampa" })
  await abrirFicha(page, produtoId)
  await campo(page, "Nome da variação").fill("Azul")
  await campo(page, "Código de barras").fill("4006381333931")
  await page.getByRole("button", { name: "Adicionar variação" }).click()
  await expect(page.getByText("Este código de barras já está em outra variação.")).toBeVisible()
})

test("funcionária abre a ficha e não vê nenhum botão de salvar ou gerar", async ({ page }) => {
  const { produtoId } = await criarProdutoTeste({ nome: "Forminha" })
  await abrirFicha(page, produtoId, FUNC)
  await expect(page.getByRole("heading", { name: "Forminha" })).toBeVisible()
  await expect(page.getByRole("button", { name: /Salvar|Gerar|Adicionar/ })).toHaveCount(0)
})

// --- Fotos, compatibilidades e situação ---

const MB = 1024 * 1024
function arquivo(nome: string, mimeType: string, tamanho = 1024) {
  return { name: nome, mimeType, buffer: Buffer.alloc(tamanho, 1) }
}
const selo = (page: Page, texto: string) => page.locator("header").getByText(texto, { exact: true })

test("produto completo fica Ativo; apagar a foto volta a Incompleto", async ({ page }) => {
  const { produtoId } = await prepararProdutoCompleto({ nome: "Caixa", categoria: "Bolos" })
  await abrirFicha(page, produtoId)
  await expect(selo(page, "Incompleto")).toBeVisible()
  await expect(page.getByText("Para ficar ativo falta: foto.")).toBeVisible()

  await campo(page, "Adicionar foto").setInputFiles(arquivo("caixa.jpg", "image/jpeg"))
  await expect(page.getByRole("img", { name: "Foto 1 de Caixa" })).toBeVisible()
  await expect(selo(page, "Ativo")).toBeVisible()

  await page.getByRole("button", { name: "Apagar foto 1" }).click()
  await expect(selo(page, "Incompleto")).toBeVisible()
  await expect(page.getByRole("img", { name: "Foto 1 de Caixa" })).toHaveCount(0)
})

test("Inativar prevalece mesmo completo; Reativar volta a Ativo", async ({ page }) => {
  const { produtoId } = await prepararProdutoCompleto({ nome: "Caixa", categoria: "Bolos" })
  await criarFotosTeste(produtoId, 1)
  await abrirFicha(page, produtoId)
  await expect(selo(page, "Ativo")).toBeVisible()
  await page.getByRole("button", { name: "Inativar produto" }).click()
  await expect(selo(page, "Inativo")).toBeVisible()
  await page.getByRole("button", { name: "Reativar produto" }).click()
  await expect(selo(page, "Ativo")).toBeVisible()
})

test("foto de 6 MB e PDF mostram as mensagens e não entram na lista", async ({ page }) => {
  const { produtoId } = await criarProdutoTeste({ nome: "Caixa" })
  await abrirFicha(page, produtoId)
  await campo(page, "Adicionar foto").setInputFiles(arquivo("grande.jpg", "image/jpeg", 6 * MB))
  await expect(page.getByText("A foto precisa ter até 5 MB.")).toBeVisible()
  await campo(page, "Adicionar foto").setInputFiles(arquivo("nota.pdf", "application/pdf"))
  await expect(page.getByText("Use uma foto em JPG, PNG ou WebP.")).toBeVisible()
  await expect(page.getByRole("img", { name: /^Foto \d+ de Caixa$/ })).toHaveCount(0)
})

test("9ª foto mostra a mensagem", async ({ page }) => {
  const { produtoId } = await criarProdutoTeste({ nome: "Caixa" })
  await criarFotosTeste(produtoId, 8)
  await abrirFicha(page, produtoId)
  await campo(page, "Adicionar foto").setInputFiles(arquivo("nona.jpg", "image/jpeg"))
  await expect(page.getByText("Cada produto pode ter até 8 fotos.")).toBeVisible()
  await expect(page.getByRole("img", { name: /^Foto \d+ de Caixa$/ })).toHaveCount(8)
})

test("compatibilidade tampa ↔ pote aparece nas duas fichas; repetir mostra a mensagem", async ({ page }) => {
  const tampa = await criarProdutoTeste({ nome: "Tampa" })
  const pote = await criarProdutoTeste({ nome: "Pote" })
  await abrirFicha(page, tampa.produtoId)
  await campo(page, "Código interno da outra variação").fill(await codigoInternoDe(pote.variacaoId))
  await campo(page, "Descrição da ligação").fill("tampa serve no pote")
  await page.getByRole("button", { name: "Ligar variações" }).click()
  const lista = page.getByRole("list", { name: "Compatibilidades" })
  await expect(lista).toContainText("Pote")
  await expect(lista).toContainText("tampa serve no pote")

  await page.goto(`/produtos/${pote.produtoId}`)
  await expect(page.getByRole("list", { name: "Compatibilidades" })).toContainText("Tampa")
  await campo(page, "Código interno da outra variação").fill(await codigoInternoDe(tampa.variacaoId))
  await page.getByRole("button", { name: "Ligar variações" }).click()
  await expect(page.getByText("Estas variações já estão ligadas.")).toBeVisible()
})

test("compatibilidade procura o código exato: _ e % não são curingas; maiúsculas não importam", async ({ page }) => {
  const pote = await criarProdutoTeste({ nome: "Pote" })
  await criarProdutoTeste({ nome: "Tampa A", variacao: { codigo_interno: "TAMPA_A" } })
  await criarProdutoTeste({ nome: "Tampa X", variacao: { codigo_interno: "TAMPAXA" } })
  await abrirFicha(page, pote.produtoId)
  const lista = page.getByRole("list", { name: "Compatibilidades" })
  const ligar = async (codigo: string) => {
    await campo(page, "Código interno da outra variação").fill(codigo)
    await page.getByRole("button", { name: "Ligar variações" }).click()
  }

  await ligar("%XA")
  await expect(page.getByText("Nenhuma variação com este código interno.")).toBeVisible()
  await expect(lista).not.toContainText("Tampa X")

  await ligar("TAMPA_A")
  await expect(lista).toContainText("Tampa A")
  await expect(lista).not.toContainText("Tampa X")

  await ligar("tampaxa")
  await expect(lista).toContainText("Tampa X")
})
