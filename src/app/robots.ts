import type { MetadataRoute } from "next"

import { regrasDoRobots } from "@/lib/loja/publicacao"

// Fechado até o dia da abertura (V28); com AMBIENTE=producao e SITE_ABERTO=1, libera só a loja (A2).
export default function robots(): MetadataRoute.Robots {
  return regrasDoRobots()
}
