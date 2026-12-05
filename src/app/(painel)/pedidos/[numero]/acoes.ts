"use server"

import { revalidatePath } from "next/cache"

import { exigirUsuario } from "@/lib/auth/sessao"
import { MENSAGENS } from "@/lib/mensagens"
import { atualizarPedido } from "@/lib/pagamento/processar"
import { criarClienteServidor } from "@/lib/supabase/servidor"

export type EstadoPedido = { erro: string; sucesso: string }

const CONHECIDAS: string[] = [MENSAGENS.pedidoMudou, MENSAGENS.marqueTodos, MENSAGENS.informeMotivoCancelamento, MENSAGENS.soAdministrador]

// Cada ação: a função do banco decide; depois devoluções e e-mails saem (P15, P17).
async function executar(
  pedido: { id: number; numero: number; codigo: string },
  chamada: (supabase: Awaited<ReturnType<typeof criarClienteServidor>>) => PromiseLike<{ error: { message: string } | null }>,
  sucesso: string,
): Promise<EstadoPedido> {
  await exigirUsuario()
  const supabase = await criarClienteServidor()
  const { error } = await chamada(supabase)
  if (error) return { erro: CONHECIDAS.includes(error.message) ? error.message : MENSAGENS.pedidoMudou, sucesso: "" }
  await atualizarPedido(pedido.id, pedido.codigo)
  revalidatePath(`/pedidos/${pedido.numero}`)
  revalidatePath("/pedidos")
  return { erro: "", sucesso }
}

type Pedido = { id: number; numero: number; codigo: string }

export async function marcarSeparado(pedido: Pedido, item: number, separado: boolean): Promise<EstadoPedido> {
  return executar(pedido, (s) => s.rpc("marcar_separado", { p_item: item, p_separado: separado }), "")
}

export async function marcarPronto(pedido: Pedido): Promise<EstadoPedido> {
  return executar(pedido, (s) => s.rpc("marcar_pronto", { p_pedido: pedido.id }), MENSAGENS.clienteAvisado)
}

export async function entregar(pedido: Pedido): Promise<EstadoPedido> {
  return executar(pedido, (s) => s.rpc("entregar_pedido", { p_pedido: pedido.id }), MENSAGENS.pedidoEntregue)
}

export async function marcarFalta(pedido: Pedido, item: number): Promise<EstadoPedido> {
  return executar(pedido, (s) => s.rpc("marcar_falta", { p_item: item }), MENSAGENS.faltaRegistrada)
}

export async function cancelar(pedido: Pedido, motivo: string): Promise<EstadoPedido> {
  if (motivo.trim().length < 3) return { erro: MENSAGENS.informeMotivoCancelamento, sucesso: "" }
  return executar(pedido, (s) => s.rpc("cancelar_pedido", { p_pedido: pedido.id, p_motivo: motivo }), MENSAGENS.pedidoCancelado)
}

export async function conferirFalta(item: number): Promise<EstadoPedido> {
  await exigirUsuario()
  const supabase = await criarClienteServidor()
  const { error } = await supabase.rpc("conferir_falta", { p_item: item })
  if (error) return { erro: CONHECIDAS.includes(error.message) ? error.message : MENSAGENS.pedidoMudou, sucesso: "" }
  revalidatePath("/pedidos/faltas")
  return { erro: "", sucesso: MENSAGENS.faltaConferida }
}
