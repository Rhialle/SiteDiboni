// Fase 3.3: a funcionária entrega o pedido enquanto o administrador cancela. Só uma ação vale: quem
// chega depois recebe "O pedido mudou" e nada volta ao estoque.
import type { Client } from "pg"
import { afterAll, afterEach, beforeAll, expect, it } from "vitest"

import {
  abrirAba,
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

it("entregar e cancelar o mesmo pedido ao mesmo tempo: vale o primeiro, o outro recebe 'O pedido mudou'", async () => {
  const { variacaoId } = await criarProduto(dono)
  const forma = await dono.query(
    "insert into public.formas_venda (variacao_id, nome, fator, preco_centavos) values ($1, 'Unidade', 1, 100) returning id",
    [variacaoId],
  )
  const pedido = await dono.query(
    `insert into public.pedidos (cliente_nome, cliente_email, cliente_celular, cliente_cpf, aceitou_politica_em, total_centavos, expira_em,
       situacao, pago_em, pronto_em)
     values ('Ana Teste', 'ana@exemplo.test', '11987654321', '52998224725', now(), 100, now() + interval '30 minutes', 'pronto', now(), now())
     returning id`,
  )
  const pedidoId = Number(pedido.rows[0].id)
  await dono.query(
    `insert into public.pedido_itens (pedido_id, variacao_id, forma_venda_id, quantidade, quantidade_base, preco_unitario_centavos, total_centavos, separado_em)
     values ($1, $2, $3, 1, 1, 100, 100, now())`,
    [pedidoId, variacaoId, forma.rows[0].id],
  )

  const a = await abrirAba()
  const b = await abrirAba()
  await a.query("select public.entregar_pedido($1)", [pedidoId])
  const cancelamento = enviar(b, "select public.cancelar_pedido($1, 'O cliente desistiu')", [pedidoId])
  await esperarTerminarOuTravar(b, cancelamento)
  await a.query("commit")
  const resultado = await cancelamento
  await terminar(b, resultado)

  expect(resultado).toEqual({ ok: false, erro: "O pedido mudou: atualize a página." })
  const situacao = await dono.query("select situacao::text from public.pedidos where id = $1", [pedidoId])
  expect(situacao.rows[0].situacao).toBe("retirado")
  const voltas = await dono.query("select count(*)::int as total from public.movimentacoes where tipo = 'devolucao_site'")
  expect(voltas.rows[0].total).toBe(0)
})

it("duas faltas do mesmo item ao mesmo tempo: uma vale, a outra recebe 'O pedido mudou', e o valor volta uma vez só", async () => {
  const { variacaoId } = await criarProduto(dono)
  const forma = await dono.query(
    "insert into public.formas_venda (variacao_id, nome, fator, preco_centavos) values ($1, 'Unidade', 1, 100) returning id",
    [variacaoId],
  )
  const pedido = await dono.query(
    `insert into public.pedidos (cliente_nome, cliente_email, cliente_celular, cliente_cpf, aceitou_politica_em, total_centavos, expira_em,
       situacao, pago_em)
     values ('Ana Teste', 'ana@exemplo.test', '11987654321', '52998224725', now(), 200, now() + interval '30 minutes', 'pago', now())
     returning id`,
  )
  const pedidoId = Number(pedido.rows[0].id)
  await dono.query("insert into public.pedido_pagamentos (pagamento_id, pedido_id, status, valor_centavos) values ($1, $2, 'approved', 200)", [
    `C-${pedidoId}`,
    pedidoId,
  ])
  const itens = await dono.query(
    `insert into public.pedido_itens (pedido_id, variacao_id, forma_venda_id, quantidade, quantidade_base, preco_unitario_centavos, total_centavos)
     values ($1, $2, $3, 1, 1, 100, 100), ($1, $2, $3, 1, 1, 100, 100) returning id`,
    [pedidoId, variacaoId, forma.rows[0].id],
  )
  const itemId = Number(itens.rows[0].id)

  const a = await abrirAba()
  const b = await abrirAba()
  await a.query("select public.marcar_falta($1)", [itemId])
  const segunda = enviar(b, "select public.marcar_falta($1)", [itemId])
  await esperarTerminarOuTravar(b, segunda)
  await a.query("commit")
  const resultado = await segunda
  await terminar(b, resultado)

  expect(resultado).toEqual({ ok: false, erro: "O pedido mudou: atualize a página." })
  const devolucoes = await dono.query("select count(*)::int as total from public.pedido_devolucoes where pedido_id = $1", [pedidoId])
  expect(devolucoes.rows[0].total).toBe(1)
})
