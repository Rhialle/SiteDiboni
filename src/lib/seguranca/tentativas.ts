import "server-only"

import { headers } from "next/headers"

import { criarClienteAdmin } from "@/lib/supabase/admin"

import { chaveDoEndereco } from "./chave-endereco"

// A8: até 10 tentativas a cada 10 minutos por ação e endereço de rede. O endereço só vai ao banco
// como HMAC com a chave secreta do servidor. Se o banco falhar, deixa passar (não trava a venda) e registra o erro.
export async function permitirTentativa(acao: "pagar" | "procurar_pedido"): Promise<boolean> {
  const cabecalhos = await headers()
  const endereco = cabecalhos.get("x-forwarded-for")?.split(",")[0]?.trim() || cabecalhos.get("x-real-ip") || "desconhecido"
  const chave = chaveDoEndereco(endereco, process.env.SUPABASE_SECRET_KEY ?? "diboni")
  const { data, error } = await criarClienteAdmin().rpc("registrar_tentativa", { p_acao: acao, p_chave: chave })
  if (error) {
    console.error("Limite de tentativas:", error.message)
    return true
  }
  return data !== false
}
