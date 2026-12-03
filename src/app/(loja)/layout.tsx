import type { Metadata } from "next"
import { Bagel_Fat_One } from "next/font/google"
import type { ReactNode } from "react"

import { BuscaComSugestoes } from "@/components/loja/busca-com-sugestoes"
import { FaixaConfianca, FaixaDeTeste, RodapeLoja, TopoLoja } from "@/components/loja/moldura-loja"
import { entradaDeTesteLigada } from "@/lib/auth/entrada-de-teste"

// Letra dos títulos da loja: gorda e redonda, parente das letras de balão do logo.
const bagel = Bagel_Fat_One({ weight: "400", subsets: ["latin"], variable: "--font-bagel-fat-one" })

export const metadata: Metadata = {
  title: { default: "Di Boni · Artigos para festas", template: "%s · Di Boni" },
  description: "Embalagens, confeitaria, festas e descartáveis. Escolha no site, pague com Pix ou cartão e retire na loja.",
  // Até a 3.4 (abrir ao público), o site não aparece no Google (V28).
  robots: { index: false, follow: false },
}

export default function LayoutLoja({ children }: { children: ReactNode }) {
  return (
    <div className={`${bagel.variable} flex min-h-full flex-1 flex-col bg-white text-tinta`}>
      {entradaDeTesteLigada() ? <FaixaDeTeste /> : null}
      <FaixaConfianca />
      <TopoLoja busca={<BuscaComSugestoes />} />
      <main className="flex flex-1 flex-col">{children}</main>
      <RodapeLoja />
    </div>
  )
}
