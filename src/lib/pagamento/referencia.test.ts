import { describe, expect, it } from "vitest"

import { lerReferencia } from "./referencia"

const CODIGO = "3f2b6c1a-9d4e-4a7b-8c21-0e5f6a7b8c9d"

describe("referência do pagamento no Mercado Pago", () => {
  it("o código do pedido vale sempre", () => {
    expect(lerReferencia(CODIGO, {})).toEqual({ codigo: CODIGO })
    expect(lerReferencia(CODIGO, { AMBIENTE: "producao" })).toEqual({ codigo: CODIGO })
  })

  it("a numérica antiga vale só fora da produção", () => {
    expect(lerReferencia("7", {})).toEqual({ id: 7 })
    expect(lerReferencia("7", { AMBIENTE: "producao" })).toBeNull()
  })

  it("qualquer outra coisa é de outro sistema", () => {
    expect(lerReferencia("abc", {})).toBeNull()
    expect(lerReferencia("", {})).toBeNull()
  })
})
