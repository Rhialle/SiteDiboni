import "server-only"

import { createHash } from "node:crypto"

import { headers } from "next/headers"

import { criarClienteAdmin } from "@/lib/supabase/admin"

// A8: até 10 tentativas a cada 10 minutos por ação e endereço de rede. O endereço só vai ao banco em
// hash. Se o banco falhar, deixa passar (não trava a venda) e registra o erro.
export async function permitirTentativa(acao: "pagar" | "procurar_pedido"): Promise<boolean> {
  const cabecalhos = await headers()
  const endereco = cabecalhos.get("x-forwarded-for")?.split(",")[0]?.trim() || cabecalhos.get("x-real-ip") || "desconhecido"
  const chave = createHash("sha256").update(endereco).digest("hex")
  const { data, error } = await criarClienteAdmin().rpc("registrar_tentativa", { p_acao: acao, p_chave: chave })
  if (error) {
    console.error("Limite de tentativas:", error.message)
    return true
  }
  return data !== false
}
