import type { MetadataRoute } from "next"

import { todosOsProdutos, secoes } from "@/lib/loja/vitrine"

// Mapa do site com as seções e os produtos ativos (V27). Só passa a valer para o Google na 3.4.
function enderecoBase(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  return "http://localhost:3000"
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = enderecoBase()
  const [listaSecoes, listaProdutos] = await Promise.all([secoes(), todosOsProdutos()])
  return [
    { url: `${base}/` },
    ...listaSecoes.map((s) => ({ url: `${base}${s.endereco}` })),
    ...listaProdutos.map((p) => ({ url: `${base}${p.endereco}` })),
  ]
}
