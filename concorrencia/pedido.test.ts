// Fase 3.2: dois pedidos do site aprovados ao mesmo tempo para a última unidade. Um fica pago, o
// outro é devolvido, e o saldo nunca fica negativo (G5, S12).
import type { Client } from "pg"
import { afterAll, afterEach, beforeAll, expect, it } from "vitest"

import {
  ADMINISTRADORA,
  abrirTransacao,
  conectarComoDono,
  criarProduto,
  enviar,
  esperarTerminarOuTravar,
  fecharAbas,
  limparCatalogo,
  prepararAdministradora,
  removerAdministradora,
  terminar,
} from "./apoio"

let dono: Client

beforeAll(async () => {
  dono = await conectarComoDono()
  await limparCatalogo(dono)
  await prepararAdministradora(dono)
})

afterEach(fecharAbas)

afterAll(async () => {
  await limparCatalogo(dono)
  await removerAdministradora(dono)
  await dono.end()
})

async function total(sql: string, valores: unknown[] = []): Promise<number> {
  return Number((await dono.query(sql, valores)).rows[0].total)
}

async function pedidoDeUm(variacaoId: string, formaId: string): Promise<number> {
  const pedido = await dono.query(
    `insert into public.pedidos (cliente_nome, cliente_email, cliente_celular, cliente_cpf, aceitou_politica_em, total_centavos, expira_em)
     values ('Ana Teste', 'ana@exemplo.test', '11987654321', '52998224725', now(), 100, now() + interval '30 minutes') returning id`,
  )
  const id: number = Number(pedido.rows[0].id)
  await dono.query(
    `insert into public.pedido_itens (pedido_id, variacao_id, forma_venda_id, quantidade, quantidade_base, preco_unitario_centavos, total_centavos)
     values ($1, $2, $3, 1, 1, 100, 100)`,
    [id, variacaoId, formaId],
  )
  return id
}

it("dois pedidos aprovados da última unidade ao mesmo tempo: um pago, o outro devolvido, saldo zero", async () => {
  const { variacaoId } = await criarProduto(dono)
  const forma = await dono.query(
    "insert into public.formas_venda (variacao_id, nome, fator, preco_centavos) values ($1, 'Unidade', 1, 100) returning id",
    [variacaoId],
  )
  const formaId: string = forma.rows[0].id
  await dono.query("select public.entrar_no_estoque($1, 1, 0.05, null, null, 'entrada_manual', 'estoque de teste', $2)", [
    variacaoId,
    ADMINISTRADORA,
  ])
  const pedidoA = await pedidoDeUm(variacaoId, formaId)
  const pedidoB = await pedidoDeUm(variacaoId, formaId)

  const APROVAR = "select public.registrar_pagamento_site($1, $2, 'approved', 100, 'pix') as resultado"
  const a = await abrirTransacao()
  const b = await abrirTransacao()
  const resultadoA = await a.query(APROVAR, [pedidoA, "MP-A"])

  const pendenteB = enviar(b, APROVAR, [pedidoB, "MP-B"])
  await esperarTerminarOuTravar(b, pendenteB)
  await a.query("commit")
  const resultadoB = await pendenteB
  await terminar(b, resultadoB)

  expect(resultadoA.rows[0].resultado).toBe("pago")
  expect(resultadoB).toEqual({ ok: true, linhas: [{ resultado: "devolver" }] })
  expect(await total("select coalesce(sum(quantidade), 0) as total from public.saldos where variacao_id = $1", [variacaoId])).toBe(0)
  expect(await total("select count(*) as total from public.saldos where quantidade < 0")).toBe(0)
  expect(await total("select count(*) as total from public.movimentacoes where tipo = 'venda_site'")).toBe(1)
  expect(await total("select count(*) as total from public.pedidos where situacao = 'devolvido'")).toBe(1)
})
