"use client"

import { AlertTriangle, ShieldCheck, Trash2 } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

import { CampoQuantidade } from "@/components/loja/por-na-sacola"
import { useSacola } from "@/components/loja/sacola-guardada"
import { formatarMoeda } from "@/lib/formatacao"
import { urlDaFoto } from "@/lib/loja/foto"
import { mudarQuantidade, tirarDaSacola } from "@/lib/loja/sacola"
import type { LinhaSacola } from "@/lib/loja/vitrine"
import { MENSAGENS } from "@/lib/mensagens"

import { cotar } from "./acoes"

const AVISOS: Record<string, string> = {
  precos: MENSAGENS.precosMudaram,
  falta: MENSAGENS.faltaProduto,
}

// A sacola (S2 a S4): a lista vem do navegador, e preço e situação vêm sempre do banco.
export function ListaSacola({ aviso }: { aviso: string | null }) {
  const [itens, gravar, carregada] = useSacola()
  const [cotacao, setCotacao] = useState<{ chave: string; linhas: LinhaSacola[] } | null>(null)
  const chave = JSON.stringify(itens)

  useEffect(() => {
    if (!carregada || !itens.length) return
    let valida = true
    cotar(itens).then(
      (linhas) => valida && setCotacao({ chave, linhas }),
      () => valida && setCotacao({ chave, linhas: [] }),
    )
    return () => {
      valida = false
    }
  }, [carregada, chave, itens])

  if (!carregada) return <div className="h-64 rounded-[28px] bg-nevoa" />

  if (!itens.length) {
    return (
      <section className="flex flex-col items-start gap-4 rounded-[28px] bg-nevoa p-8">
        <h2 className="text-2xl font-bold text-tinta">Sacola vazia</h2>
        <p className="text-tinta-suave">Escolha os produtos e ponha na sacola para pagar com Pix ou cartão.</p>
        <Link href="/" className="flex min-h-11 items-center rounded-full bg-magenta px-6 font-bold text-white">
          Ver os produtos
        </Link>
      </section>
    )
  }

  const linhas = cotacao?.chave === chave ? cotacao.linhas : null
  const linhaDe = (formaId: string) => linhas?.find((l) => l.formaId === formaId)
  const tudoCerto = linhas !== null && itens.every((i) => linhaDe(i.formaId)?.situacao === "ok")
  const total = (linhas ?? []).reduce((soma, l) => soma + (l.situacao === "ok" ? (l.totalCentavos ?? 0) : 0), 0)
  const mensagemAviso = aviso ? AVISOS[aviso] : undefined

  return (
    <div className="grid gap-6 pb-28 lg:grid-cols-[1fr_360px] lg:items-start lg:pb-0">
      <div className="flex flex-col gap-4">
        {mensagemAviso ? (
          <p role="alert" className="flex items-center gap-3 rounded-2xl bg-creme-sol p-4 font-semibold text-tinta">
            <AlertTriangle aria-hidden className="size-5 shrink-0 text-coral" /> {mensagemAviso}
          </p>
        ) : null}
        <ul aria-label="Produtos na sacola" className="flex flex-col gap-3">
          {itens.map((item) => {
            const linha = linhaDe(item.formaId)
            const nome = linha?.nome ?? "Produto"
            const acabou = linha?.situacao === "esgotado" || linha?.situacao === "fora"
            return (
              <li
                key={item.formaId}
                aria-label={nome}
                className={`flex flex-wrap items-center gap-4 rounded-[28px] border-[1.5px] bg-white p-4 ${
                  acabou ? "border-borda-loja opacity-80" : "border-borda-loja"
                }`}
              >
                <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-nevoa">
                  {linha?.foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={urlDaFoto(linha.foto)} alt="" loading="lazy" className="size-full object-contain p-2" />
                  ) : null}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  {linha?.endereco ? (
                    <Link href={linha.endereco} className="font-semibold text-tinta hover:text-magenta">
                      {nome}
                    </Link>
                  ) : (
                    <span className="font-semibold text-tinta">{nome}</span>
                  )}
                  {linha?.detalhe ? <span className="text-sm text-tinta-suave">{linha.detalhe}</span> : null}
                  {acabou ? <span className="font-semibold text-coral">Acabou na loja</span> : null}
                  {linha?.situacao === "sem_quantidade" ? (
                    <span className="font-semibold text-coral">Não temos essa quantidade agora</span>
                  ) : null}
                  {linha?.situacao === "ok" && linha.proximaQuantidade && linha.proximoPrecoCentavos !== null ? (
                    <span className="w-fit rounded-full bg-rosa-confeito px-3 py-1 text-sm font-semibold text-ameixa">
                      Leve mais {linha.proximaQuantidade - item.quantidade} e cada um sai por {formatarMoeda(linha.proximoPrecoCentavos)}
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-4">
                  {!acabou ? (
                    <CampoQuantidade
                      rotulo={`Quantidade de ${nome}`}
                      valor={item.quantidade}
                      aoMudar={(n) => gravar(mudarQuantidade(itens, item.formaId, n))}
                    />
                  ) : null}
                  <div className="flex w-28 flex-col items-end">
                    {linha?.situacao === "ok" && linha.totalCentavos !== null ? (
                      <>
                        <span className="text-lg font-extrabold tabular-nums text-tinta">{formatarMoeda(linha.totalCentavos)}</span>
                        {linha.precoUnitarioCentavos !== null && item.quantidade > 1 ? (
                          <span className="text-sm text-tinta-suave tabular-nums">{formatarMoeda(linha.precoUnitarioCentavos)} cada</span>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => gravar(tirarDaSacola(itens, item.formaId))}
                    className="flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-tinta-suave hover:bg-nevoa hover:text-coral"
                  >
                    <Trash2 aria-hidden className="size-4" /> Tirar da sacola
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
        <Link href="/" className="w-fit font-semibold text-magenta underline underline-offset-4">
          Continuar comprando
        </Link>
      </div>

      <aside
        aria-label="Resumo"
        className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-3 border-t border-borda-loja bg-white p-4 shadow-[0_-8px_24px_-12px_rgb(17_26_83/0.3)] lg:static lg:rounded-[28px] lg:border lg:p-6 lg:shadow-none"
      >
        <p className="flex items-baseline justify-between text-lg">
          <span className="text-tinta-suave">Total</span>
          <strong className="text-2xl tabular-nums text-tinta">{linhas ? formatarMoeda(total) : "…"}</strong>
        </p>
        <p className="hidden text-sm text-tinta-suave lg:block">Você paga com Pix ou cartão pelo Mercado Pago no próximo passo.</p>
        <p className="hidden items-start gap-2 text-sm text-tinta-suave lg:flex">
          <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-menta" />
          O estoque é conferido de novo na hora de pagar. Nada sai da prateleira antes disso.
        </p>
        {tudoCerto ? (
          <Link
            href="/sacola/dados"
            className="flex min-h-12 items-center justify-center rounded-full bg-sol text-lg font-bold text-tinta shadow-[0_4px_0_var(--color-sol-base)]"
          >
            Continuar
          </Link>
        ) : (
          <button type="button" disabled className="min-h-12 rounded-full bg-nevoa text-lg font-bold text-tinta-suave">
            Continuar
          </button>
        )}
      </aside>
    </div>
  )
}
