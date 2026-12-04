import { describe, expect, it } from "vitest"

import { partesComDestaque } from "./destaque"

describe("destaque do trecho buscado", () => {
  it("destaca sem ligar para maiúscula", () => {
    expect(partesComDestaque("Forminha de papel nº 4", "form")).toEqual([
      { texto: "Form", destaque: true },
      { texto: "inha de papel nº 4", destaque: false },
    ])
  })

  it("destaca sem ligar para acento", () => {
    expect(partesComDestaque("Balão nº 9", "balao")).toEqual([
      { texto: "Balão", destaque: true },
      { texto: " nº 9", destaque: false },
    ])
  })

  it("sem o trecho no nome, nada fica em destaque", () => {
    expect(partesComDestaque("Granulado", "granuado")).toEqual([{ texto: "Granulado", destaque: false }])
  })
})
