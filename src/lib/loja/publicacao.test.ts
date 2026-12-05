import { describe, expect, it } from "vitest"

import { emProducao, regrasDoRobots, siteAberto } from "./publicacao"

const ABERTO = { AMBIENTE: "producao", SITE_ABERTO: "1", NEXT_PUBLIC_SITE_URL: "https://diboni.com.br/" }

describe("publicação do site", () => {
  it("produção só com AMBIENTE=producao", () => {
    expect(emProducao({ AMBIENTE: "producao" })).toBe(true)
    expect(emProducao({})).toBe(false)
  })

  it("SITE_ABERTO sozinho (numa prévia) não abre", () => {
    expect(siteAberto({ SITE_ABERTO: "1" })).toBe(false)
    expect(siteAberto(ABERTO)).toBe(true)
  })

  it("fechado, o robots bloqueia tudo", () => {
    expect(regrasDoRobots({})).toEqual({ rules: { userAgent: "*", disallow: "/" } })
  })

  it("aberto, libera a loja e nunca o painel, a sacola ou os pedidos", () => {
    const r = regrasDoRobots(ABERTO)
    const regras = Array.isArray(r.rules) ? r.rules[0] : r.rules
    expect(regras.allow).toEqual(expect.arrayContaining(["/", "/secao/", "/produto/", "/privacidade"]))
    expect(regras.disallow).toEqual(expect.arrayContaining(["/inicio", "/pedidos", "/balcao", "/sacola", "/pedido", "/busca", "/api/", "/entrar"]))
    expect(r.sitemap).toBe("https://diboni.com.br/sitemap.xml")
  })
})
