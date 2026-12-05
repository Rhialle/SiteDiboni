import type { MetadataRoute } from "next"

import { enderecoDoSiteEmPublicacao } from "@/lib/loja/publicacao"
import { todosOsProdutos, secoes } from "@/lib/loja/vitrine"

// Mapa do site com as seções e os produtos ativos (V27). Só passa a valer para o Google na 3.4.
function enderecoBase(): string {
  return enderecoDoSiteEmPublicacao()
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
