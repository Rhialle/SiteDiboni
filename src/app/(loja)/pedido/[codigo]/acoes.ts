"use server"

import { redirect } from "next/navigation"

import { MENSAGENS } from "@/lib/mensagens"
import { novaTentativa } from "@/lib/pagamento/pedido"

// S14: tentar de novo no mesmo pedido, com Pix ou cartão, enquanto ele vale.
export async function tentarDeNovo(codigo: string, meio: "pix" | "cartao"): Promise<void> {
  const resultado = await novaTentativa(codigo, meio)
  if (resultado && "urlPagamento" in resultado) redirect(resultado.urlPagamento)
  const erro = resultado?.erro === MENSAGENS.pagamentoDesligado ? "desligado" : resultado ? "falhou" : null
  redirect(`/pedido/${encodeURIComponent(codigo)}${erro ? `?erro=${erro}` : ""}`)
}
