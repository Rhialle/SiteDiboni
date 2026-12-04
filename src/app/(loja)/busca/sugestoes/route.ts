import { NextResponse, type NextRequest } from "next/server"

import { produtos, secoes } from "@/lib/loja/vitrine"

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()
}

// Sugestões da busca do topo (V21): até 3 produtos, a seção mais provável e o total. Nunca em cache.
export async function GET(request: NextRequest) {
  const termo = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 100).trim()
  if (termo.length < 2) return NextResponse.json({ produtos: [], secao: null, total: 0 })

  const [lista, todas] = await Promise.all([
    produtos({ termo, soDisponiveis: false, aptidoes: [], ordem: "mais_pedidos", quantos: 3 }),
    secoes(),
  ])
  const procurado = normalizar(termo)
  const secao = todas.find((s) => normalizar(s.nome).includes(procurado) || procurado.includes(normalizar(s.nome)))
  return NextResponse.json(
    { produtos: lista.itens, secao: secao ? { nome: secao.nome, endereco: secao.endereco } : null, total: lista.total },
    { headers: { "Cache-Control": "no-store" } },
  )
}
