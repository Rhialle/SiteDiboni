import { describe, expect, it } from "vitest"

import { lerFiltro, urlDoFiltro } from "./filtro"

describe("filtro da vitrine pela URL", () => {
  it("sem parâmetros: tudo, mais pedidos, 24 por vez", () => {
    expect(lerFiltro({}, {})).toEqual({ soDisponiveis: false, aptidoes: [], ordem: "mais_pedidos", quantos: 24 })
  })

  it("lê só o que tem, aptidões, ordem e quantos blocos", () => {
    expect(lerFiltro({ so: "1", apt: "forno,alimento", ordem: "menor_preco", mais: "2" }, { secao: "s1" })).toEqual({
      secao: "s1",
      soDisponiveis: true,
      aptidoes: ["forno", "alimento"],
      ordem: "menor_preco",
      quantos: 48,
    })
  })

  it("ignora valores desconhecidos e limita os blocos", () => {
    expect(lerFiltro({ apt: "forno,xyz", ordem: "barato", mais: "99" }, {})).toMatchObject({
      aptidoes: ["forno"],
      ordem: "mais_pedidos",
      quantos: 1200,
    })
    expect(lerFiltro({ mais: "-3" }, {}).quantos).toBe(24)
  })

  it("passa de 192 produtos: o décimo bloco traz 240", () => {
    expect(lerFiltro({ mais: "10" }, {}).quantos).toBe(240)
  })

  it("monta a URL com a mudança e sem os valores padrão", () => {
    const filtro = lerFiltro({ so: "1", apt: "forno" }, {})
    expect(urlDoFiltro("/secao/confeitaria-0f0f0f0f", filtro, { soDisponiveis: false })).toBe(
      "/secao/confeitaria-0f0f0f0f?apt=forno",
    )
    expect(urlDoFiltro("/secao/x-0f0f0f0f", filtro, { ordem: "menor_preco" })).toBe(
      "/secao/x-0f0f0f0f?so=1&apt=forno&ordem=menor_preco",
    )
    expect(urlDoFiltro("/busca", { ...filtro, termo: "forma bolo" }, { quantos: 48 })).toBe(
      "/busca?q=forma+bolo&so=1&apt=forno&mais=2",
    )
  })
})
