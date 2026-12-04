import { describe, expect, it } from "vitest"

import { contarItens, lerSacola, mudarQuantidade, porNaSacola, tirarDaSacola } from "./sacola"

const A = "11111111-1111-4111-8111-111111111111"
const B = "22222222-2222-4222-8222-222222222222"

describe("sacola guardada no navegador", () => {
  it("texto estragado vira sacola vazia", () => {
    expect(lerSacola("{oi")).toEqual([])
    expect(lerSacola(null)).toEqual([])
    expect(lerSacola('{"formaId":"x"}')).toEqual([])
  })

  it("descarta quantidade fora de 1 a 999 e forma que não é um código", () => {
    const texto = JSON.stringify([
      { formaId: A, quantidade: 0 },
      { formaId: A, quantidade: 1000 },
      { formaId: A, quantidade: "abc" },
      { formaId: A, quantidade: 2.5 },
      { formaId: "nao-e-codigo", quantidade: 1 },
      { formaId: B, quantidade: 3 },
    ])
    expect(lerSacola(texto)).toEqual([{ formaId: B, quantidade: 3 }])
  })

  it("guarda no máximo 50 itens", () => {
    const muitos = Array.from({ length: 60 }, (_, i) => ({
      formaId: `${String(i).padStart(8, "0")}-1111-4111-8111-111111111111`,
      quantidade: 1,
    }))
    expect(lerSacola(JSON.stringify(muitos))).toHaveLength(50)
  })
})

describe("mexer na sacola", () => {
  it("pôr a mesma forma duas vezes soma, até 999", () => {
    expect(porNaSacola(porNaSacola([], A, 2), A, 3)).toEqual([{ formaId: A, quantidade: 5 }])
    expect(porNaSacola([{ formaId: A, quantidade: 900 }], A, 200)).toEqual([{ formaId: A, quantidade: 999 }])
  })

  it("mudar a quantidade fica entre 1 e 999", () => {
    expect(mudarQuantidade([{ formaId: A, quantidade: 2 }], A, 7)).toEqual([{ formaId: A, quantidade: 7 }])
    expect(mudarQuantidade([{ formaId: A, quantidade: 2 }], A, 0)).toEqual([{ formaId: A, quantidade: 1 }])
    expect(mudarQuantidade([{ formaId: A, quantidade: 2 }], A, 5000)).toEqual([{ formaId: A, quantidade: 999 }])
  })

  it("tirar da sacola remove só aquela forma", () => {
    expect(tirarDaSacola([{ formaId: A, quantidade: 2 }, { formaId: B, quantidade: 1 }], A)).toEqual([{ formaId: B, quantidade: 1 }])
  })

  it("conta os itens somando as quantidades", () => {
    expect(contarItens([{ formaId: A, quantidade: 2 }, { formaId: B, quantidade: 3 }])).toBe(5)
  })
})
