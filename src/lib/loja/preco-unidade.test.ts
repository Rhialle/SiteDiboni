import { describe, expect, it } from "vitest"

import { precoPorUnidade } from "./preco-unidade"

const sem = (t: string | null) => t?.replace(/\s/g, " ") ?? null

describe("preço de cada unidade da embalagem", () => {
  it("pacote com 100 a R$ 15,00: R$ 0,15", () => {
    expect(sem(precoPorUnidade(1500, 100))).toBe("R$ 0,15")
  })

  it("mostra a terceira casa quando os centavos não bastam", () => {
    expect(sem(precoPorUnidade(350, 100))).toBe("R$ 0,035")
    expect(sem(precoPorUnidade(400, 1000))).toBe("R$ 0,004")
  })

  it("abaixo de R$ 0,001 não mostra nada (nunca R$ 0,00)", () => {
    expect(precoPorUnidade(1, 10000)).toBeNull()
  })
})
