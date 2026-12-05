import type { Metadata } from "next"

import { FormularioDados } from "./formulario-dados"

export const metadata: Metadata = {
  title: "Seus dados e pagamento",
  // Nunca no Google: só tem sentido para quem está comprando (A2).
  robots: { index: false, follow: false },
}

export default function PaginaDados() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Seus dados e pagamento</h1>
      <FormularioDados />
    </div>
  )
}
