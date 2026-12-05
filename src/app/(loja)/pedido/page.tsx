import type { Metadata } from "next"

import { FormularioProcurar } from "./formulario-procurar"

export const metadata: Metadata = {
  title: "Acompanhar pedido",
  // Nunca no Google: só tem sentido para quem está comprando (A2).
  robots: { index: false, follow: false },
}

export default function PaginaAcompanhar() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-10 sm:px-6">
      <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Acompanhar pedido</h1>
      <p className="text-lg text-tinta-suave">Digite o número do pedido e o e-mail que você usou na compra.</p>
      <FormularioProcurar />
    </div>
  )
}
