"use client"

import { AlertTriangle, ArrowLeft, CreditCard, Lock, QrCode, ShieldCheck } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useId, useState, useTransition } from "react"

import { useSacola } from "@/components/loja/sacola-guardada"
import { formatarMoeda } from "@/lib/formatacao"
import type { DadosCliente } from "@/lib/loja/cliente"
import type { LinhaSacola } from "@/lib/loja/vitrine"

import { cotar, pagar, type EstadoPagar } from "../acoes"

type Campo = keyof DadosCliente

function CampoTexto({
  nome,
  rotulo,
  ajuda,
  erro,
  valor,
  aoMudar,
  tipo = "text",
  autoComplete,
  inputMode,
}: {
  nome: Campo
  rotulo: string
  ajuda?: string
  erro?: string
  valor: string
  aoMudar: (v: string) => void
  tipo?: string
  autoComplete?: string
  inputMode?: "text" | "email" | "tel" | "numeric"
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold text-tinta">
        {rotulo}
      </label>
      <input
        id={id}
        name={nome}
        type={tipo}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        autoComplete={autoComplete}
        inputMode={inputMode}
        aria-invalid={erro ? true : undefined}
        aria-describedby={`${id}-ajuda`}
        className={`h-13 rounded-2xl border-[1.5px] bg-white px-4 text-lg outline-none focus:border-magenta focus:ring-4 focus:ring-magenta/20 ${
          erro ? "border-coral" : "border-borda-loja"
        }`}
      />
      <p id={`${id}-ajuda`} className={`text-sm ${erro ? "font-semibold text-coral" : "text-tinta-suave"}`}>
        {erro ?? ajuda}
      </p>
    </div>
  )
}

function OpcaoPagamento({
  valor,
  escolhido,
  aoEscolher,
  titulo,
  texto,
  icone,
}: {
  valor: "pix" | "cartao"
  escolhido: boolean
  aoEscolher: () => void
  titulo: string
  texto: string
  icone: React.ReactNode
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-4 rounded-[22px] border-[1.5px] p-4 ${
        escolhido ? "border-2 border-magenta bg-rosa-confeito" : "border-borda-loja bg-white"
      }`}
    >
      <input type="radio" name="meio" value={valor} checked={escolhido} onChange={aoEscolher} className="mt-1 size-5 accent-magenta" />
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lilas text-uva">{icone}</span>
      <span className="flex flex-col">
        <span className="font-bold text-tinta">{titulo}</span>
        <span className="text-sm text-tinta-suave">{texto}</span>
      </span>
    </label>
  )
}

// Seus dados e pagamento (S5, S9): sem conta; o pedido nasce no servidor e o cliente vai ao Mercado Pago.
export function FormularioDados() {
  const router = useRouter()
  const [itens, , carregada] = useSacola()
  const [linhas, setLinhas] = useState<LinhaSacola[] | null>(null)
  const [dados, setDados] = useState<DadosCliente>({ nome: "", email: "", celular: "", cpf: "", aceitou: false })
  const [meio, setMeio] = useState<"pix" | "cartao">("pix")
  const [estado, setEstado] = useState<EstadoPagar>({})
  const [enviando, iniciar] = useTransition()
  const chave = JSON.stringify(itens)

  useEffect(() => {
    if (!carregada) return
    if (!itens.length) {
      router.replace("/sacola")
      return
    }
    let valida = true
    cotar(itens).then((l) => valida && setLinhas(l))
    return () => {
      valida = false
    }
  }, [carregada, chave, itens, router])

  const tudoCerto = linhas !== null && linhas.length > 0 && linhas.every((l) => l.situacao === "ok")
  useEffect(() => {
    if (linhas !== null && !tudoCerto) router.replace("/sacola?aviso=falta")
  }, [linhas, tudoCerto, router])

  if (!carregada || linhas === null) return <div className="h-96 rounded-[28px] bg-nevoa" />

  const total = linhas.reduce((soma, l) => soma + (l.totalCentavos ?? 0), 0)
  const mudar = (campo: Campo) => (valor: string) => setDados((d) => ({ ...d, [campo]: valor }))
  const erros = estado.erros ?? {}

  return (
    <form
      noValidate
      className="grid gap-6 pb-28 lg:grid-cols-[1fr_380px] lg:items-start lg:pb-0"
      onSubmit={(e) => {
        e.preventDefault()
        iniciar(async () => {
          setEstado(await pagar(itens, dados, total, meio))
        })
      }}
    >
      <div className="flex flex-col gap-6">
        {estado.erro ? (
          <p role="alert" className="flex items-center gap-3 rounded-2xl bg-creme-sol p-4 font-semibold text-tinta">
            <AlertTriangle aria-hidden className="size-5 shrink-0 text-coral" /> {estado.erro}
          </p>
        ) : null}

        <section aria-labelledby="quem-retira" className="flex flex-col gap-4 rounded-[28px] bg-white p-5 shadow-[0_10px_30px_-18px_rgb(17_26_83/0.35)] sm:p-7">
          <h2 id="quem-retira" className="text-xl font-bold text-uva">
            Quem vai retirar
          </h2>
          <CampoTexto nome="nome" rotulo="Nome completo" ajuda="Use o nome que a pessoa vai dizer no balcão." erro={erros.nome} valor={dados.nome} aoMudar={mudar("nome")} autoComplete="name" />
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoTexto nome="email" rotulo="E-mail" tipo="email" inputMode="email" erro={erros.email} valor={dados.email} aoMudar={mudar("email")} autoComplete="email" ajuda="Para falar sobre o pedido." />
            <CampoTexto nome="celular" rotulo="Celular" tipo="tel" inputMode="tel" ajuda="Só para falar sobre o pedido, se precisar." erro={erros.celular} valor={dados.celular} aoMudar={mudar("celular")} autoComplete="tel-national" />
          </div>
          <CampoTexto nome="cpf" rotulo="CPF" inputMode="numeric" ajuda="O Mercado Pago pede o CPF para o pagamento." erro={erros.cpf} valor={dados.cpf} aoMudar={mudar("cpf")} />
        </section>

        <section aria-labelledby="como-pagar" className="flex flex-col gap-4 rounded-[28px] bg-white p-5 shadow-[0_10px_30px_-18px_rgb(17_26_83/0.35)] sm:p-7">
          <div>
            <h2 id="como-pagar" className="text-xl font-bold text-uva">
              Como você quer pagar
            </h2>
            <p className="text-sm text-tinta-suave">O pagamento é feito pelo Mercado Pago, antes da retirada.</p>
          </div>
          <div role="radiogroup" aria-label="Formas de pagamento" className="flex flex-col gap-3">
            <OpcaoPagamento valor="pix" escolhido={meio === "pix"} aoEscolher={() => setMeio("pix")} titulo="Pix" texto="Aprovado na hora. Você paga pelo app do seu banco." icone={<QrCode aria-hidden className="size-5" />} />
            <OpcaoPagamento valor="cartao" escolhido={meio === "cartao"} aoEscolher={() => setMeio("cartao")} titulo="Cartão de crédito" texto="Você digita o cartão na página segura do Mercado Pago." icone={<CreditCard aria-hidden className="size-5" />} />
          </div>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={dados.aceitou}
              onChange={(e) => setDados((d) => ({ ...d, aceitou: e.target.checked }))}
              aria-invalid={erros.aceitou ? true : undefined}
              className="mt-1 size-5 accent-magenta"
            />
            <span className="text-tinta">
              Li e aceito a{" "}
              <Link href="/privacidade" target="_blank" className="font-semibold text-magenta underline underline-offset-4">
                política de privacidade
              </Link>
              .
            </span>
          </label>
          {erros.aceitou ? <p className="text-sm font-semibold text-coral">{erros.aceitou}</p> : null}
          <p className="flex items-center gap-2 text-sm text-tinta-suave">
            <ShieldCheck aria-hidden className="size-4 shrink-0 text-menta" /> A Di Boni não vê nem guarda os dados do seu cartão.
          </p>
        </section>

        <Link href="/sacola" className="flex w-fit items-center gap-2 font-semibold text-magenta">
          <ArrowLeft aria-hidden className="size-4" /> Voltar para a sacola
        </Link>
      </div>

      <aside aria-label="Resumo do pedido" className="flex flex-col gap-4 rounded-[28px] bg-white p-5 shadow-[0_10px_30px_-18px_rgb(17_26_83/0.35)] sm:p-6">
        <h2 className="text-lg font-bold text-uva">Seu pedido</h2>
        <ul className="flex flex-col gap-2">
          {linhas.map((l) => (
            <li key={l.formaId} className="flex justify-between gap-3 text-sm">
              <span className="text-tinta">
                {l.quantidade} × {l.nome}
                {l.detalhe ? <span className="block text-tinta-suave">{l.detalhe}</span> : null}
              </span>
              <span className="font-semibold tabular-nums text-tinta">{formatarMoeda(l.totalCentavos ?? 0)}</span>
            </li>
          ))}
        </ul>
        <p className="flex items-baseline justify-between border-t border-borda-loja pt-3">
          <span className="text-tinta-suave">Total</span>
          <strong className="text-2xl tabular-nums text-tinta">{formatarMoeda(total)}</strong>
        </p>
        <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-2 border-t border-borda-loja bg-white p-4 lg:static lg:border-0 lg:p-0">
          <button
            type="submit"
            disabled={enviando}
            className="flex min-h-13 items-center justify-center gap-2 rounded-full bg-sol px-6 text-lg font-bold text-tinta shadow-[0_4px_0_var(--color-sol-base)] disabled:opacity-70"
          >
            <Lock aria-hidden className="size-5" />
            {enviando ? "Abrindo o pagamento…" : `Pagar ${formatarMoeda(total)} com ${meio === "pix" ? "Pix" : "cartão"}`}
          </button>
          <p className="text-center text-sm text-tinta-suave">Você vai para a página do Mercado Pago e volta para cá depois de pagar.</p>
        </div>
      </aside>
    </form>
  )
}
