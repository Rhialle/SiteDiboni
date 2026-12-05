"use server"

import { redirect } from "next/navigation"

import { validarCliente, type DadosCliente } from "@/lib/loja/cliente"
import { lerSacola, type ItemSacola } from "@/lib/loja/sacola"
import { cotarSacola, type LinhaSacola } from "@/lib/loja/vitrine"
import { MENSAGENS } from "@/lib/mensagens"
import { iniciarPagamento, type MeioPagamento } from "@/lib/pagamento/pedido"
import { permitirTentativa } from "@/lib/seguranca/tentativas"

// A lista da sacola, no navegador, pede a cotação ao banco (S2): nunca usa preço guardado.
export async function cotar(itens: ItemSacola[]): Promise<LinhaSacola[]> {
  return cotarSacola(lerSacola(JSON.stringify(itens)))
}

export type EstadoPagar = { erros?: Partial<Record<keyof DadosCliente, string>>; erro?: string }

// "Pagar" (S5 a S9): confere os dados, cria o pedido e leva ao Mercado Pago. Preço mudado ou falta
// de produto voltam para a sacola com o aviso.
export async function pagar(
  itens: ItemSacola[],
  dados: DadosCliente,
  totalCentavos: number,
  meio: MeioPagamento,
): Promise<EstadoPagar> {
  const conferido = validarCliente(dados)
  if (!conferido.ok) return { erros: conferido.erros }
  if (!(await permitirTentativa("pagar"))) return { erro: MENSAGENS.muitasTentativas }
  const resultado = await iniciarPagamento(lerSacola(JSON.stringify(itens)), conferido.cliente, totalCentavos, meio === "cartao" ? "cartao" : "pix")
  if ("erro" in resultado) {
    if (resultado.erro === MENSAGENS.precosMudaram) redirect("/sacola?aviso=precos")
    if (resultado.erro === MENSAGENS.faltaProduto) redirect("/sacola?aviso=falta")
    return { erro: resultado.erro }
  }
  redirect(resultado.urlPagamento)
}
