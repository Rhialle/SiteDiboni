import "server-only"

import { criarClienteAdmin } from "@/lib/supabase/admin"

import { consultarPagamento, devolverPagamento } from "./mercado-pago"

export type ResultadoProcessamento = "pago" | "devolver" | "nada"

// S10 a S13: pergunta o pagamento ao Mercado Pago (nunca confia no aviso), registra no banco (que
// decide de uma vez só) e, quando o banco manda, devolve. Uma devolução que falha lança erro, para o
// aviso responder 500 e o Mercado Pago mandar de novo.
export async function processarPagamento(pagamentoId: string): Promise<ResultadoProcessamento> {
  const pagamento = await consultarPagamento(pagamentoId)
  if (!Number.isSafeInteger(pagamento.pedidoId) || pagamento.pedidoId <= 0) return "nada"

  const admin = criarClienteAdmin()
  const { data, error } = await admin.rpc("registrar_pagamento_site", {
    p_pedido: pagamento.pedidoId,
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
  return resultado
}
