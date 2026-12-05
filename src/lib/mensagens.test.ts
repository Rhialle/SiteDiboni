import { describe, expect, it } from "vitest"

import { avisosDoInicio, mensagemListaCortada, mensagemNaoContadas, mensagemNotaImportada } from "./mensagens"

const SEM_NADA = {
  vencendo: 0,
  faixa_maior: 30,
  vencidos: 0,
  abaixo_minimo: 0,
  solicitacoes_pendentes: 0,
  conferencia_em: null,
  conferencia_divergencias: null,
  notas_aguardando: 0,
  vendas_sem_saldo: 0,
  caixas_com_diferenca: 0,
  caixa_aberto_desde: null,
  pedidos_separar: 0,
  pedidos_atrasados: 0,
}

describe("avisosDoInicio", () => {
  it("sem nada a avisar, a lista fica vazia", () => {
    expect(avisosDoInicio(SEM_NADA)).toEqual([])
  })

  it("monta um aviso por contagem maior que zero, do mais urgente para o menos, com o link certo", () => {
    expect(
      avisosDoInicio({ ...SEM_NADA, vencendo: 2, vencidos: 1, abaixo_minimo: 3, solicitacoes_pendentes: 4 }),
    ).toEqual([
      {
        tipo: "vencidos",
        quantidade: 1,
        resto: "lote(s) vencidos com saldo",
        texto: "1 lote(s) vencidos com saldo",
        link: "/alertas",
      },
      {
        tipo: "vencendo",
        quantidade: 2,
        resto: "lote(s) vencem em até 30 dias",
        texto: "2 lote(s) vencem em até 30 dias",
        link: "/alertas",
      },
      {
        tipo: "abaixoDoMinimo",
        quantidade: 3,
        resto: "variação(ões) abaixo do estoque mínimo",
        texto: "3 variação(ões) abaixo do estoque mínimo",
        link: "/alertas",
      },
      {
        tipo: "solicitacoes",
        quantidade: 4,
        resto: "solicitação(ões) pendente(s)",
        texto: "4 solicitação(ões) pendente(s)",
        link: "/estoque/solicitacoes",
      },
    ])
  })

  it("notas aguardando o administrador levam para a lista já filtrada", () => {
    expect(avisosDoInicio({ ...SEM_NADA, notas_aguardando: 2 })).toEqual([
      {
        tipo: "notas",
        quantidade: 2,
        resto: "nota(s) aguardando o administrador",
        texto: "2 nota(s) aguardando o administrador",
        link: "/notas?situacao=aguardando_administrador",
      },
    ])
  })

  it("a conferência só aparece quando achou diferença", () => {
    expect(avisosDoInicio({ ...SEM_NADA, conferencia_em: "2026-10-27T09:00:00Z", conferencia_divergencias: 0 })).toEqual([])
    const texto = "A conferência de 27/10/2026 achou 2 diferença(s) entre saldo e movimentações."
    expect(avisosDoInicio({ ...SEM_NADA, conferencia_em: "2026-10-27T09:00:00Z", conferencia_divergencias: 2 })).toEqual([
      { tipo: "conferencia", quantidade: null, resto: texto, texto, link: null },
    ])
  })
})

describe("mensagemNotaImportada", () => {
  it("com todos os itens ligados, a nota fica pronta para revisar", () => {
    expect(mensagemNotaImportada("123", "Doces Exemplo Ltda", 0)).toBe(
      "Nota 123 de Doces Exemplo Ltda: importada, pronta para revisar.",
    )
  })

  it("com itens sem ligação, diz quantos o administrador precisa ligar", () => {
    expect(mensagemNotaImportada("456", "Embalagens Exemplo Ltda", 3)).toBe(
      "Nota 456 de Embalagens Exemplo Ltda: importada, aguardando o administrador ligar 3 item(ns).",
    )
  })
})

describe("mensagemNaoContadas", () => {
  it("uma variação fica no singular", () => {
    expect(mensagemNaoContadas(1)).toBe("Ver a 1 variação não contada")
  })

  it("várias ficam no plural", () => {
    expect(mensagemNaoContadas(28)).toBe("Ver as 28 variações não contadas")
  })
})

describe("mensagemListaCortada", () => {
  it("diz quantas aparecem e como ver as outras", () => {
    expect(mensagemListaCortada(1000)).toBe("Mostrando as primeiras 1000. Conte estas e as outras aparecem.")
  })
})

describe("avisos do balcão no Início", () => {
  it("vendas sem saldo e caixas com diferença viram cartas para o administrador conferir", () => {
    expect(avisosDoInicio({ ...SEM_NADA, vendas_sem_saldo: 2, caixas_com_diferenca: 1 })).toEqual([
      {
        tipo: "semSaldo",
        quantidade: 2,
        resto: "venda(s) sem saldo a conferir",
        texto: "2 venda(s) sem saldo a conferir",
        link: "/vendas/sem-saldo",
      },
      {
        tipo: "caixaDiferenca",
        quantidade: 1,
        resto: "caixa(s) com diferença a conferir",
        texto: "1 caixa(s) com diferença a conferir",
        link: "/caixa",
      },
    ])
  })

  it("caixa aberto desde outro dia vira uma faixa com a data", () => {
    const texto = "O caixa está aberto desde 20/11/2026: feche o caixa do dia."
    expect(avisosDoInicio({ ...SEM_NADA, caixa_aberto_desde: "2026-11-20T12:00:00Z" })).toEqual([
      { tipo: "caixaAberto", quantidade: null, resto: texto, texto, link: "/caixa" },
    ])
  })

  it("pedidos do site: para separar primeiro, atrasados para o administrador", () => {
    expect(avisosDoInicio({ ...SEM_NADA, pedidos_separar: 2, pedidos_atrasados: 1 })).toEqual([
      { tipo: "pedidosSeparar", quantidade: 2, resto: "pedido(s) do site para separar", texto: "2 pedido(s) do site para separar", link: "/pedidos" },
      { tipo: "pedidosAtrasados", quantidade: 1, resto: "pedido(s) atrasado(s)", texto: "1 pedido(s) atrasado(s)", link: "/pedidos?aba=atrasados" },
    ])
  })
})
