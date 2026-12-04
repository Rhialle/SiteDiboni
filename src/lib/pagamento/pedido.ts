import "server-only"

import type { Cliente } from "@/lib/loja/cliente"
import type { ItemSacola } from "@/lib/loja/sacola"
import { MENSAGENS } from "@/lib/mensagens"
import { criarClienteAdmin } from "@/lib/supabase/admin"

import { criarPreferencia, pagamentoLigado } from "./mercado-pago"

export type MeioPagamento = "pix" | "cartao"
export type ResultadoPagamento = { urlPagamento: string } | { erro: string }

// As mensagens que o banco devolve em criar_pedido e que o cliente pode ler como estão.
const MENSAGENS_DO_PEDIDO: string[] = [
  MENSAGENS.sacolaVazia,
  MENSAGENS.quantidadeSite,
  MENSAGENS.precosMudaram,
  MENSAGENS.faltaProduto,
  MENSAGENS.nomeRetirada,
  MENSAGENS.emailInvalido,
  MENSAGENS.celularComDdd,
  MENSAGENS.cpfInvalido,
  MENSAGENS.aceitePolitica,
]

function registrarFalha(onde: string, erro: unknown) {
  // Sem dados do cliente nem chaves: só o que falhou.
  console.error(`Pagamento do site (${onde}):`, erro instanceof Error ? erro.message : erro)
}

async function abrirPagamento(
  pedido: { id: number; numero: number; codigo: string; totalCentavos: number; expiraEm: Date },
  cliente: Pick<Cliente, "nome" | "email" | "cpf">,
  meio: MeioPagamento,
): Promise<ResultadoPagamento> {
  try {
    const preferencia = await criarPreferencia({
      pedidoId: pedido.id,
      numero: pedido.numero,
      codigo: pedido.codigo,
      totalCentavos: pedido.totalCentavos,
      cliente,
      expiraEm: pedido.expiraEm,
      meio,
    })
    return { urlPagamento: preferencia.urlPagamento }
  } catch (erro) {
    registrarFalha("preferência", erro)
    return { erro: MENSAGENS.pagamentoFalhou }
  }
}

// S7 a S9: o banco recalcula e confere tudo e cria o pedido; depois o cliente vai ao Mercado Pago.
export async function iniciarPagamento(
  itens: ItemSacola[],
  cliente: Cliente,
  totalCentavos: number,
  meio: MeioPagamento,
): Promise<ResultadoPagamento> {
  if (!pagamentoLigado()) return { erro: MENSAGENS.pagamentoDesligado }
  const admin = criarClienteAdmin()
  const { data, error } = await admin.rpc("criar_pedido", {
    p_itens: itens.map((i) => ({ forma_id: i.formaId, quantidade: i.quantidade })),
    p_cliente: { ...cliente, aceitou_politica: true },
    p_total_centavos: totalCentavos,
  })
  if (error) {
    if (MENSAGENS_DO_PEDIDO.includes(error.message)) return { erro: error.message }
    registrarFalha("criar pedido", error.message)
    return { erro: MENSAGENS.pagamentoFalhou }
  }
  const pedido = data?.[0]
  if (!pedido) return { erro: MENSAGENS.pagamentoFalhou }
  const { data: dados, error: erroLeitura } = await admin
    .from("pedidos")
    .select("expira_em")
    .eq("id", pedido.pedido_id)
    .single()
  if (erroLeitura) {
    registrarFalha("ler pedido", erroLeitura.message)
    return { erro: MENSAGENS.pagamentoFalhou }
  }
  return abrirPagamento(
    { id: pedido.pedido_id, numero: pedido.numero, codigo: pedido.codigo, totalCentavos, expiraEm: new Date(dados.expira_em) },
    cliente,
    meio,
  )
}

// S14: tentar de novo no mesmo pedido, enquanto ele vale e não foi pago. Devolve null se não dá.
export async function novaTentativa(codigo: string, meio: MeioPagamento): Promise<ResultadoPagamento | null> {
  if (!pagamentoLigado()) return { erro: MENSAGENS.pagamentoDesligado }
  const { data: pedido, error } = await criarClienteAdmin()
    .from("pedidos")
    .select("id, numero, codigo, total_centavos, expira_em, situacao, cliente_nome, cliente_email, cliente_cpf")
    .eq("codigo", codigo)
    .maybeSingle()
  if (error) {
    registrarFalha("ler pedido", error.message)
    return { erro: MENSAGENS.pagamentoFalhou }
  }
  if (!pedido || pedido.situacao !== "aguardando_pagamento" || new Date(pedido.expira_em) <= new Date()) return null
  return abrirPagamento(
    {
      id: pedido.id,
      numero: pedido.numero,
      codigo: pedido.codigo,
      totalCentavos: pedido.total_centavos,
      expiraEm: new Date(pedido.expira_em),
    },
    { nome: pedido.cliente_nome, email: pedido.cliente_email, cpf: pedido.cliente_cpf },
    meio,
  )
}
