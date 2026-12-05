import "server-only"

import { enviarEmailsDoPedido } from "@/lib/email/pedidos"
import { criarClienteAdmin } from "@/lib/supabase/admin"

import { consultarPagamento, devolverPagamento } from "./mercado-pago"

export type ResultadoProcessamento = "pago" | "devolver" | "nada"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// A6: a referência é o código do pedido; as numéricas antigas (modo de teste) ainda valem. Qualquer
// outra coisa é de outro sistema e fica de fora.
async function pedidoDaReferencia(admin: ReturnType<typeof criarClienteAdmin>, referencia: string): Promise<number | null> {
  if (/^\d{1,15}$/.test(referencia)) return Number(referencia)
  if (!UUID.test(referencia)) return null
  const { data } = await admin.from("pedidos").select("id").eq("codigo", referencia).maybeSingle()
  return data?.id ?? null
}

// S10 a S13: pergunta o pagamento ao Mercado Pago (nunca confia no aviso), registra no banco (que
// decide de uma vez só) e, quando o banco manda, devolve. Uma devolução que falha lança erro, para o
// aviso responder 500 e o Mercado Pago mandar de novo.
export async function processarPagamento(pagamentoId: string): Promise<ResultadoProcessamento> {
  const pagamento = await consultarPagamento(pagamentoId)
  const admin = criarClienteAdmin()
  const pedidoId = await pedidoDaReferencia(admin, pagamento.referencia)
  if (pedidoId === null) return "nada"

  const { data, error } = await admin.rpc("registrar_pagamento_site", {
    p_pedido: pedidoId,
    p_pagamento: pagamento.id,
    p_status: pagamento.status,
    p_valor_centavos: pagamento.valorCentavos,
    p_tipo: pagamento.tipo,
    p_link_pix: pagamento.linkPix ?? undefined,
  })
  if (error) {
    if (error.message === "Pedido não encontrado.") return "nada"
    throw new Error(`registrar pagamento: ${error.message}`)
  }
  const resultado = data as ResultadoProcessamento

  if (resultado === "devolver") {
    await devolverPagamento(pagamento.id)
    const { error: erroMarca } = await admin.rpc("marcar_pagamento_devolvido", { p_pagamento: pagamento.id })
    if (erroMarca) throw new Error(`marcar devolução: ${erroMarca.message}`)
  }
  if (resultado !== "nada") await enviarEmailsDoPedido(pedidoId)
  return resultado
}

// S12/S13: a página do pedido tenta de novo as devoluções que ainda não saíram (o Mercado Pago pode
// ter estado fora do ar). Uma falha aqui fica no registro e a página diz que ainda está devolvendo.
export async function concluirDevolucoes(codigo: string): Promise<void> {
  const admin = criarClienteAdmin()
  const { data, error } = await admin.rpc("devolucoes_pendentes", { p_codigo: codigo })
  if (error) throw new Error(`devoluções pendentes: ${error.message}`)
  for (const pagamentoId of (data ?? []) as string[]) {
    await devolverPagamento(pagamentoId)
    const { error: erroMarca } = await admin.rpc("marcar_pagamento_devolvido", { p_pagamento: pagamentoId })
    if (erroMarca) throw new Error(`marcar devolução: ${erroMarca.message}`)
  }
}

// P9, P14, P15: as devoluções parciais (faltou um item, cancelamento) que ainda não saíram.
export async function concluirDevolucoesParciais(pedidoId: number): Promise<void> {
  const admin = criarClienteAdmin()
  const { data, error } = await admin.rpc("devolucoes_a_fazer", { p_pedido: pedidoId })
  if (error) throw new Error(`devoluções a fazer: ${error.message}`)
  for (const d of data ?? []) {
    await devolverPagamento(d.pagamento_id, { devolucaoId: d.devolucao_id, valorCentavos: d.valor_centavos })
    const { error: erroMarca } = await admin.rpc("marcar_devolucao_feita", { p_devolucao: d.devolucao_id })
    if (erroMarca) throw new Error(`marcar devolução: ${erroMarca.message}`)
  }
}

// Depois de qualquer mudança no pedido, e sempre que alguém o abre: devoluções primeiro, depois os
// e-mails. Nunca lança; o que falhar fica pendente para a próxima vez.
export async function atualizarPedido(pedidoId: number, codigo: string): Promise<void> {
  try {
    await concluirDevolucoes(codigo)
    await concluirDevolucoesParciais(pedidoId)
  } catch (erro) {
    console.error("Devolução pendente:", erro instanceof Error ? erro.message : erro)
  }
  await enviarEmailsDoPedido(pedidoId)
}

// A página do cliente só tem o código do pedido.
export async function atualizarPedidoPeloCodigo(codigo: string): Promise<void> {
  const { data, error } = await criarClienteAdmin().from("pedidos").select("id").eq("codigo", codigo).maybeSingle()
  if (error || !data) return
  await atualizarPedido(data.id, codigo)
}
