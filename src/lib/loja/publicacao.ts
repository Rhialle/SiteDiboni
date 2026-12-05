import type { MetadataRoute } from "next"

// Publicação do site (fase 3.4, A1 a A3). Duas variáveis decidem, sem mudar código no dia da abertura:
// AMBIENTE=producao (o site de verdade) e SITE_ABERTO=1 (o Google pode ver; só vale em produção).

type Ambiente = Record<string, string | undefined>

export function emProducao(ambiente: Ambiente = process.env): boolean {
  return ambiente.AMBIENTE === "producao"
}

export function siteAberto(ambiente: Ambiente = process.env): boolean {
  return emProducao(ambiente) && ambiente.SITE_ABERTO === "1"
}

// Endereço do site: o configurado, o da publicação principal ou o da prévia em que o cliente está.
export function enderecoDoSiteEmPublicacao(ambiente: Ambiente = process.env): string {
  if (ambiente.NEXT_PUBLIC_SITE_URL) return ambiente.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")
  if (ambiente.VERCEL_ENV === "production" && ambiente.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${ambiente.VERCEL_PROJECT_PRODUCTION_URL}`
  }
  if (ambiente.VERCEL_URL) return `https://${ambiente.VERCEL_URL}`
  return "http://localhost:3000"
}

// O painel e as páginas do cliente nunca entram no Google.
const NUNCA = [
  "/inicio", "/balcao", "/caixa", "/vendas", "/pedidos", "/produtos", "/estoque", "/alertas", "/notas", "/inventario",
  "/categorias", "/usuarios", "/configuracoes", "/sacola", "/pedido", "/busca", "/api/", "/entrar", "/auth", "/sair",
  "/recuperar-senha", "/redefinir-senha", "/sem-permissao",
]

export function regrasDoRobots(ambiente: Ambiente = process.env): MetadataRoute.Robots {
  if (!siteAberto(ambiente)) return { rules: { userAgent: "*", disallow: "/" } }
  return {
    rules: { userAgent: "*", allow: ["/", "/secao/", "/produto/", "/privacidade"], disallow: NUNCA },
    sitemap: `${enderecoDoSiteEmPublicacao(ambiente)}/sitemap.xml`,
  }
}
