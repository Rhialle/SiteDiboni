import { describe, expect, it } from "vitest"

import { modeloEmail, type EmailPendente } from "./modelos"

const BASE: EmailPendente = {
  id: 1,
  tipo: "pago",
  referencia: "",
  para: "ana@exemplo.test",
  nome: "Ana",
  numero: 1046,
  codigo: "c0d1g0",
  totalCentavos: 5340,
  itens: [{ nome: "Granulado colorido", detalhe: "Porção de 250 g", quantidade: 1, total_centavos: 990 }],
  detalhe: {},
}
const SITE = "https://loja.teste"
const LOJA = { endereco: "Rua das Festas, 10", horario: "Seg a sáb, 8h às 18h" }

describe("modelos dos e-mails do pedido", () => {
  it("cada tipo tem o seu assunto", () => {
    expect(modeloEmail(BASE, SITE, LOJA).assunto).toBe("Pedido nº 1046 pago: já estamos separando")
    expect(modeloEmail({ ...BASE, tipo: "pronto" }, SITE, LOJA).assunto).toBe("Pedido nº 1046 pronto para retirar")
    expect(modeloEmail({ ...BASE, tipo: "cancelado" }, SITE, LOJA).assunto).toBe("Pedido nº 1046 cancelado")
    expect(modeloEmail({ ...BASE, tipo: "nao_deu" }, SITE, LOJA).assunto).toBe("Pedido nº 1046: não deu para separar")
  })

  it("o pronto leva o botão para acompanhar o pedido e o endereço da loja", () => {
    const { html } = modeloEmail({ ...BASE, tipo: "pronto" }, SITE, LOJA)
    expect(html).toContain('href="https://loja.teste/pedido/c0d1g0"')
    expect(html).toContain("Acompanhar meu pedido")
    expect(html).toContain("Rua das Festas, 10")
  })

  it("texto vindo do banco sai escapado", () => {
    const { html } = modeloEmail({ ...BASE, nome: "<script>x</script>" }, SITE, LOJA)
    expect(html).not.toContain("<script>")
    expect(html).toContain("&lt;script&gt;")
  })

  it("não deu para separar um item diz qual e quanto volta", () => {
    const { html } = modeloEmail({ ...BASE, tipo: "nao_deu", referencia: "7", detalhe: { item: "Granulado colorido", valor_centavos: 990 } }, SITE, LOJA)
    expect(html).toContain("Granulado colorido")
    expect(html).toMatch(/R\$\s9,90/)
  })

  it("quando faltou tudo, o e-mail não diz que o resto continua", () => {
    const { html } = modeloEmail(
      { ...BASE, tipo: "nao_deu", referencia: "7", detalhe: { item: "Granulado colorido", valor_centavos: 990, todos_faltaram: true } },
      SITE,
      LOJA,
    )
    expect(html).not.toContain("o resto do pedido continua")
    expect(html).toContain("Não deu para separar nenhum produto")
  })

  it("no e-mail de pronto, o item que faltou aparece como faltou", () => {
    const { html } = modeloEmail(
      { ...BASE, tipo: "pronto", itens: [...BASE.itens, { nome: "Vela", detalhe: "Dourada", quantidade: 1, total_centavos: 500, faltou: true }] },
      SITE,
      LOJA,
    )
    expect(html).toMatch(/Vela[\s\S]*faltou/)
  })
})
