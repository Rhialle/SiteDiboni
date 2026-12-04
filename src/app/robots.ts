import type { MetadataRoute } from "next"

// Até a 3.4 (abrir ao público), nada é indexado (V28). A 3.4 libera as páginas da loja e aponta o mapa do site.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } }
}
