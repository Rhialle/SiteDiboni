import { describe, expect, it } from "vitest"

import { enderecoProduto, enderecoSecao, prefixoDoEndereco } from "./endereco"

describe("endereços da loja", () => {
  it("monta o endereço do produto com o nome sem acento e o prefixo", () => {
    expect(enderecoProduto("a1b2c3d4", "Forminha de papel nº 4")).toBe("/produto/forminha-de-papel-n-4-a1b2c3d4")
  })

  it("monta o endereço da seção", () => {
    expect(enderecoSecao("0f0f0f0f", "Descartáveis")).toBe("/secao/descartaveis-0f0f0f0f")
  })

  it("lê o prefixo do fim do endereço", () => {
    expect(prefixoDoEndereco("forminha-de-papel-n-4-a1b2c3d4")).toBe("a1b2c3d4")
  })

  it("endereço sem prefixo válido não tem prefixo", () => {
    expect(prefixoDoEndereco("qualquer-coisa")).toBeNull()
    expect(prefixoDoEndereco("abc-A1B2C3D4")).toBeNull()
  })

  it("nome muito longo vira um nome de até 60 caracteres", () => {
    const endereco = enderecoProduto("a1b2c3d4", "a".repeat(200))
    const nome = endereco.replace("/produto/", "").replace(/-a1b2c3d4$/, "")
    expect(nome.length).toBeLessThanOrEqual(60)
  })

  it("nome só com símbolos ainda tem endereço válido", () => {
    expect(enderecoProduto("a1b2c3d4", "!!!")).toBe("/produto/produto-a1b2c3d4")
    expect(prefixoDoEndereco("produto-a1b2c3d4")).toBe("a1b2c3d4")
  })
})
