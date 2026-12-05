import { describe, expect, it } from "vitest"

import { cpfValido, validarCliente } from "./cliente"

const CERTO = { nome: "Ana Teste", email: "Ana@Exemplo.test ", celular: "(11) 98765-4321", cpf: "529.982.247-25", aceitou: true }

describe("CPF", () => {
  it("aceita um CPF com os dígitos certos, com ou sem pontuação", () => {
    expect(cpfValido("529.982.247-25")).toBe(true)
    expect(cpfValido("52998224725")).toBe(true)
  })

  it("recusa dígitos iguais, dígito errado e tamanho errado", () => {
    expect(cpfValido("111.111.111-11")).toBe(false)
    expect(cpfValido("123.456.789-00")).toBe(false)
    expect(cpfValido("123")).toBe(false)
  })
})

describe("dados de quem vai retirar", () => {
  it("dados certos voltam limpos", () => {
    expect(validarCliente(CERTO)).toEqual({
      ok: true,
      cliente: { nome: "Ana Teste", email: "ana@exemplo.test", celular: "11987654321", cpf: "52998224725" },
    })
  })

  it("e-mail sem @ tem a mensagem do Figma", () => {
    expect(validarCliente({ ...CERTO, email: "ana.exemplo.test" })).toEqual({ ok: false, erros: { email: "Confira o e-mail: falta o @." } })
  })

  it("celular sem DDD é recusado", () => {
    expect(validarCliente({ ...CERTO, celular: "98765-432" })).toEqual({ ok: false, erros: { celular: "Informe o celular com DDD." } })
  })

  it("CPF inválido, nome vazio e sem aceite dizem o que fazer", () => {
    const r = validarCliente({ ...CERTO, nome: " ", cpf: "111.111.111-11", aceitou: false })
    expect(r).toEqual({
      ok: false,
      erros: {
        nome: "Informe o nome de quem vai retirar.",
        cpf: "Confira o CPF.",
        aceitou: "Para continuar, aceite a política de privacidade.",
      },
    })
  })
})
