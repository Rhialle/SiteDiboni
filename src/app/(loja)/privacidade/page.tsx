import type { Metadata } from "next"
import { Suspense, type ReactNode } from "react"

import { dadosDaLoja } from "@/lib/loja/vitrine"
import { formatarCnpj } from "@/lib/validacao/cnpj"

export const metadata: Metadata = {
  title: "Política de privacidade",
  description: "Como a Di Boni cuida dos dados de quem compra pelo site.",
}

// G13, A5: a política final, em linguagem simples. Quem cuida dos dados vem de Configurações.
export default function PaginaPrivacidade() {
  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 text-lg text-tinta sm:px-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Política de privacidade</h1>
        <p className="text-base text-tinta-suave">Última atualização: 5 de dezembro de 2026</p>
      </div>

      <Secao titulo="Quem cuida dos seus dados">
        <Suspense fallback={<p>A Di Boni é quem cuida dos dados de quem compra pelo site.</p>}>
          <QuemCuida />
        </Suspense>
      </Secao>

      <Secao titulo="Que dados guardamos e para quê">
        <p>
          Quando você faz um pedido, guardamos o seu <strong>nome</strong> (de quem vai retirar), <strong>e-mail</strong>,{" "}
          <strong>celular</strong> e <strong>CPF</strong>, e o que você comprou. Usamos esses dados só para o seu pedido: receber o
          pagamento, separar os produtos, avisar você por e-mail e entregar no balcão a quem vai retirar.
        </p>
        <p>
          Tratamos esses dados porque são necessários para atender o pedido que você fez (Lei Geral de Proteção de Dados, LGPD,
          art. 7º, V). Não usamos os seus dados para propaganda e não os vendemos.
        </p>
      </Secao>

      <Secao titulo="Com quem compartilhamos">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>Mercado Pago</strong>, que recebe o pagamento. Você digita o cartão na página do Mercado Pago: a Di Boni não vê
            nem guarda os dados do seu cartão.
          </li>
          <li>
            <strong>O serviço de e-mail</strong> que manda os avisos do pedido.
          </li>
          <li>
            <strong>Os serviços que hospedam o site e o banco de dados</strong>, que guardam as informações para a loja.
          </li>
        </ul>
        <p>Esses serviços só usam os dados para fazer o trabalho deles para a loja.</p>
      </Secao>

      <Secao titulo="Por quanto tempo">
        <p>
          Guardamos os dados do pedido pelo tempo que a lei exige que a loja guarde o registro das vendas. Depois disso, eles podem ser
          apagados.
        </p>
      </Secao>

      <Secao titulo="Seus direitos">
        <p>
          Você pode pedir para saber quais dados seus a loja tem, corrigir o que estiver errado, saber com quem eles foram
          compartilhados e pedir para apagar o que a lei permitir apagar.
        </p>
        <Suspense fallback={<p>Para pedir, fale com a loja.</p>}>
          <ComoPedir />
        </Suspense>
      </Secao>

      <Secao titulo="Cookies">
        <p>
          O site não usa cookies de propaganda nem de rastreamento. A sua sacola fica guardada só no seu navegador, até você terminar a
          compra.
        </p>
      </Secao>
    </article>
  )
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl font-bold text-uva">{titulo}</h2>
      {children}
    </section>
  )
}

async function QuemCuida() {
  const loja = await dadosDaLoja()
  if (!loja.razaoSocial) {
    return <p>A Di Boni é quem cuida dos dados de quem compra pelo site.</p>
  }
  return (
    <p>
      {loja.razaoSocial}
      {loja.cnpj ? `, CNPJ ${formatarCnpj(loja.cnpj)}` : ""}, a loja Di Boni, é quem cuida dos dados de quem compra pelo site.
    </p>
  )
}

async function ComoPedir() {
  const loja = await dadosDaLoja()
  return <p>Para pedir, fale com a loja{loja.contato ? `: ${loja.contato}` : ""}, ou no balcão.</p>
}
