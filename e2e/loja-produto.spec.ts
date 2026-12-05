import { expect, test, type Page } from "@playwright/test"

import { abrirCaixaTeste, venderTeste } from "./apoio/banco"
import {
  atributosDaVariacaoTeste,
  codigoInternoDe,
  compatibilidadeTeste,
  criarCategoriaTeste,
  criarEstoqueTeste,
  criarFaixaTeste,
  criarFormaTeste,
  criarProdutoTeste,
  criarFotosTeste,
  criarUsuarioTeste,
  inativarProdutoTeste,
  limparCatalogo,
  limparUsuarios,
  ncmTeste,
  outraVariacaoTeste,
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

async function abrirPelaBusca(page: Page, nome: string) {
  await page.goto(`/busca?q=${encodeURIComponent(nome)}`)
  await page.getByRole("list", { name: "Resultados da busca" }).getByRole("link", { name: new RegExp(nome) }).first().click()
  await expect(page).toHaveURL(/\/produto\//)
  await expect(page.getByRole("heading", { name: nome, level: 1, exact: true })).toBeVisible()
}

test("a página do produto mostra trilha, selos, etiqueta, faixas, escolhas e Combina com", async ({ page }) => {
  const forminhas = await criarCategoriaTeste("Forminhas", confeitaria)
  const forminha = await produtoNaLojaTeste({
    nome: "Forminha de papel nº 4", categoriaId: forminhas, precoCentavos: 1500, estoque: 200, usuarioId: dona,
    forno: true, alimento: true, variacao: "Marrom", forma: { nome: "Pacote com 100", fator: 100 },
  })
  await atributosDaVariacaoTeste(forminha.variacaoId, { Cor: "Marrom" })
  await criarFaixaTeste(forminha.formaId, 5, 1350)
  await criarFormaTeste(forminha.variacaoId, { nome: "Unidade", fator: 1, preco_centavos: 20 })
  const rosa = await outraVariacaoTeste(forminha.produtoId, "Rosa", { Cor: "Rosa" })
  await criarFormaTeste(rosa, { nome: "Pacote com 100", fator: 100, preco_centavos: 1500 })
  const granulado = await produtoNaLojaTeste({ nome: "Granulado colorido", categoriaId: confeitaria, precoCentavos: 990, estoque: 5, usuarioId: dona })
  await compatibilidadeTeste(forminha.variacaoId, granulado.variacaoId)
  const codigo = await codigoInternoDe(forminha.variacaoId)

  await abrirPelaBusca(page, "Forminha de papel nº 4")
  const trilha = page.getByRole("navigation", { name: "Caminho" })
  await expect(trilha.getByRole("link", { name: "Confeitaria" })).toBeVisible()
  await expect(trilha.getByRole("link", { name: "Forminhas" })).toBeVisible()
  await expect(page.getByText(`Código ${codigo}`)).toBeVisible()
  await expect(page.getByRole("list", { name: "Para que serve" }).getByText("Vai ao forno")).toBeVisible()
  await expect(page.getByRole("list", { name: "Para que serve" }).getByText("Para alimentos")).toBeVisible()
  await expect(page.getByText(/R\$\s0,20/).first()).toBeVisible()

  const embalagem = page.getByRole("group", { name: "Embalagem" })
  await embalagem.getByRole("button", { name: "Pacote com 100" }).click()
  await expect(page.getByText(/R\$\s15,00/).first()).toBeVisible()
  await expect(page.getByText(/R\$\s0,15 cada unidade/)).toBeVisible()
  await expect(page.getByRole("cell", { name: "5 ou mais" })).toBeVisible()
  await expect(page.getByRole("cell", { name: /R\$\s13,50 cada/ })).toBeVisible()

  const cor = page.getByRole("group", { name: "Cor" })
  await expect(cor.getByRole("button", { name: "Rosa" })).toBeDisabled()
  await expect(page.getByText("Tem na loja", { exact: true })).toBeVisible()
  // 3.2 (S1): a forma disponível tem a quantidade e o Pôr na sacola.
  await expect(page.getByRole("button", { name: "Pôr na sacola" })).toBeVisible()
  await expect(page.getByRole("list", { name: "Combina com" }).getByText("Granulado colorido")).toBeVisible()
})

test("vender no balcão o último pacote deixa o produto Esgotado no site", async ({ page }) => {
  const copo = await produtoNaLojaTeste({
    nome: "Copo descartável 300 ml", categoriaId: confeitaria, precoCentavos: 890, estoque: 50, usuarioId: dona,
    forma: { nome: "Pacote com 50", fator: 50 },
  })
  await abrirPelaBusca(page, "Copo descartável 300 ml")
  await expect(page.getByText("Tem na loja", { exact: true })).toBeVisible()
  await abrirCaixaTeste(dona)
  await venderTeste(dona, copo.formaId, 1, 890)
  await page.reload()
  await expect(page.getByText("Esgotado").first()).toBeVisible()
})

test("no granel, a porção esgotada aparece riscada e sem preço por unidade", async ({ page }) => {
  const { produtoId, variacaoId } = await criarProdutoTeste({ nome: "Granulado de chocolate", tipo_venda: "peso", categorias: [confeitaria] })
  await ncmTeste(produtoId)
  await criarFormaTeste(variacaoId, { nome: "Granel", fator: 1000, preco_centavos: 4000, peso_variavel: true })
  await criarFormaTeste(variacaoId, { nome: "Porção de 100 g", fator: 100, preco_centavos: 490, porcao: true })
  await criarFormaTeste(variacaoId, { nome: "Porção de 250 g", fator: 250, preco_centavos: 1150, porcao: true })
  await criarFotosTeste(produtoId, 1)
  await criarEstoqueTeste(variacaoId, { quantidade: 200, custo: 0.03, usuarioId: dona })

  await abrirPelaBusca(page, "Granulado de chocolate")
  const porcao = page.getByRole("group", { name: "Porção" })
  await expect(porcao.getByRole("button", { name: "Porção de 250 g" })).toBeDisabled()
  await expect(porcao.getByRole("button", { name: "Granel" })).toHaveCount(0)
  await expect(page.getByText(/cada unidade/)).toHaveCount(0)
})

test("endereço que não existe ou produto inativado mostra Produto não encontrado", async ({ page }) => {
  await page.goto("/produto/nada-00000000")
  await expect(page.getByRole("heading", { name: "Produto não encontrado" })).toBeVisible()

  const caixa = await produtoNaLojaTeste({ nome: "Caixa para bolo", categoriaId: confeitaria, precoCentavos: 450, estoque: 3, usuarioId: dona })
  await abrirPelaBusca(page, "Caixa para bolo")
  const endereco = page.url()
  await inativarProdutoTeste(caixa.produtoId)
  await page.goto(endereco)
  await expect(page.getByRole("heading", { name: "Produto não encontrado" })).toBeVisible()
})
