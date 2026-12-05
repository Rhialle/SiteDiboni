"use server"

import { redirect } from "next/navigation"

import { MENSAGENS } from "@/lib/mensagens"
import { permitirTentativa } from "@/lib/seguranca/tentativas"
import { criarClientePublico } from "@/lib/supabase/publico"

// P20: número e e-mail da compra levam à página do pedido; dados que não batem dão sempre a mesma
// resposta, sem dizer qual dos dois está errado.
export async function procurarPedido(_anterior: { erro: string }, dados: FormData): Promise<{ erro: string }> {
  const numero = Number(String(dados.get("numero") ?? "").replace(/\D/g, ""))
  const email = String(dados.get("email") ?? "").slice(0, 200)
  if (!(await permitirTentativa("procurar_pedido"))) return { erro: MENSAGENS.muitasTentativas }
  if (!Number.isSafeInteger(numero) || numero <= 0 || !email.trim()) return { erro: MENSAGENS.pedidoNaoAchado }
  const { data, error } = await criarClientePublico().rpc("procurar_pedido", { p_numero: numero, p_email: email })
  if (error || !data) return { erro: MENSAGENS.pedidoNaoAchado }
  redirect(`/pedido/${data}`)
}
