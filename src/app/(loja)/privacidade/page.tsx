import type { Metadata } from "next"
import { Suspense } from "react"

import { dadosDaLoja } from "@/lib/loja/vitrine"

export const metadata: Metadata = { title: "Política de privacidade" }

// G13, S5: texto provisório da 3.2; o texto final entra na 3.4.
export default function PaginaPrivacidade() {
  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-10 text-lg text-tinta sm:px-6">
      <span className="w-fit rounded-full bg-creme-sol px-3 py-1 text-sm font-semibold">Texto provisório</span>
      <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Política de privacidade</h1>
      <p>
        Para fazer o seu pedido, a Di Boni guarda o seu <strong>nome</strong>, <strong>e-mail</strong>, <strong>celular</strong> e{" "}
        <strong>CPF</strong>. Usamos esses dados só para o pedido: confirmar o pagamento, separar os produtos e entregar no balcão a quem
        vai retirar.
      </p>
      <p>
        O pagamento é feito pelo <strong>Mercado Pago</strong>, que recebe os dados necessários para cobrar. A Di Boni não vê nem guarda os
        dados do seu cartão.
      </p>
      <p>Não vendemos nem passamos os seus dados para mais ninguém.</p>
      <Suspense fallback={<p>Para pedir para ver ou apagar os seus dados, fale com a loja.</p>}>
        <Contato />
      </Suspense>
    </article>
  )
}

async function Contato() {
  const loja = await dadosDaLoja()
  return (
    <p>
      Para pedir para ver ou apagar os seus dados, fale com a loja{loja.contato ? `: ${loja.contato}` : ""}.
    </p>
  )
}
