import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { emailLigado, enviarEmail } from "./resend"

describe("Resend", () => {
  const chamadas: { url: string; init: RequestInit }[] = []
  let status = 200

  beforeEach(() => {
    chamadas.length = 0
    status = 200
    vi.stubEnv("RESEND_API_KEY", "chave-falsa")
    vi.stubEnv("RESEND_API_URL", "http://resend.teste")
    vi.stubEnv("EMAIL_REMETENTE", "Di Boni <pedidos@loja.teste>")
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      chamadas.push({ url, init })
      return new Response(JSON.stringify({ id: "e-1" }), { status })
    })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it("manda o e-mail com o remetente da loja", async () => {
    await enviarEmail({ para: "ana@exemplo.test", assunto: "Oi", html: "<p>oi</p>" })
    expect(chamadas[0].url).toBe("http://resend.teste/emails")
    expect(new Headers(chamadas[0].init.headers).get("authorization")).toBe("Bearer chave-falsa")
    expect(JSON.parse(String(chamadas[0].init.body))).toEqual({
      from: "Di Boni <pedidos@loja.teste>",
      to: ["ana@exemplo.test"],
      subject: "Oi",
      html: "<p>oi</p>",
    })
  })

  it("manda a chave de idempotência e tem limite de tempo", async () => {
    await enviarEmail({ para: "ana@exemplo.test", assunto: "Oi", html: "<p>oi</p>", chave: "pedido-email-7" })
    expect(new Headers(chamadas[0].init.headers).get("idempotency-key")).toBe("pedido-email-7")
    expect(chamadas[0].init.signal).toBeInstanceOf(AbortSignal)
  })

  it("um erro do Resend lança sem mostrar a chave", async () => {
    status = 500
    await expect(enviarEmail({ para: "a@b.c", assunto: "x", html: "x" })).rejects.toThrow(/500/)
    await expect(enviarEmail({ para: "a@b.c", assunto: "x", html: "x" })).rejects.not.toThrow(/chave-falsa/)
  })

  it("sem a chave, o e-mail está desligado", () => {
    vi.stubEnv("RESEND_API_KEY", "")
    expect(emailLigado()).toBe(false)
  })
})
