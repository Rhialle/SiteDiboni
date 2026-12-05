import { createHash } from "node:crypto"

import { describe, expect, it } from "vitest"

import { chaveDoEndereco } from "./chave-endereco"

describe("chave do endereço de rede", () => {
  it("usa um segredo: não é o SHA-256 puro do endereço (que se reverte por força bruta)", () => {
    const puro = createHash("sha256").update("203.0.113.7").digest("hex")
    expect(chaveDoEndereco("203.0.113.7", "segredo")).not.toBe(puro)
  })

  it("o mesmo endereço dá sempre a mesma chave, e outro endereço outra", () => {
    expect(chaveDoEndereco("203.0.113.7", "segredo")).toBe(chaveDoEndereco("203.0.113.7", "segredo"))
    expect(chaveDoEndereco("203.0.113.8", "segredo")).not.toBe(chaveDoEndereco("203.0.113.7", "segredo"))
  })
})
