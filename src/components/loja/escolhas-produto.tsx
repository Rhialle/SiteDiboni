"use client"

import { Check, Mail, Store, X } from "lucide-react"
import { useState } from "react"

import { formatarMoeda } from "@/lib/formatacao"
import { precoPorUnidade } from "@/lib/loja/preco-unidade"
import type { FormaNoSite, VariacaoNoSite } from "@/lib/loja/vitrine"

import { EtiquetaPreco } from "./etiqueta-preco"
import { PorNaSacola } from "./por-na-sacola"

function formaInicial(v: VariacaoNoSite): FormaNoSite {
  const disponiveis = v.formas.filter((f) => f.disponivel)
  return [...(disponiveis.length ? disponiveis : v.formas)].sort((a, b) => a.precoCentavos - b.precoCentavos)[0]
}

// O rótulo da escolha: o atributo que todas as variações têm (ex.: "Cor"), ou "Opção".
function rotuloDaEscolha(variacoes: VariacaoNoSite[]): string {
  const chaves = Object.keys(variacoes[0]?.atributos ?? {})
  return chaves.length === 1 && variacoes.every((v) => Object.keys(v.atributos).join() === chaves[0]) ? chaves[0] : "Opção"
}

function Opcao({ nome, escolhida, esgotada, aoEscolher }: { nome: string; escolhida: boolean; esgotada: boolean; aoEscolher: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={escolhida}
      disabled={esgotada}
      onClick={aoEscolher}
      className={`flex min-h-11 items-center gap-2 rounded-full border-[1.5px] px-4 font-semibold transition-colors ${
        esgotada
          ? "cursor-not-allowed border-borda-loja bg-nevoa text-tinta-suave line-through"
          : escolhida
            ? "border-2 border-magenta bg-rosa-confeito"
            : "border-borda-loja bg-white hover:border-magenta/40"
      }`}
    >
      {nome}
      {escolhida && !esgotada ? <Check aria-hidden className="size-4 text-magenta" strokeWidth={3} /> : null}
    </button>
  )
}

// Preço na etiqueta, faixas, variação e embalagem (V23, V24) e, na forma disponível, a quantidade e
// "Pôr na sacola" (S1).
export function EscolhasProduto({ variacoes, porPeso }: { variacoes: VariacaoNoSite[]; porPeso: boolean }) {
  const inicial = variacoes.find((v) => v.disponivel) ?? variacoes[0]
  const [variacao, setVariacao] = useState(inicial)
  const [forma, setForma] = useState(() => formaInicial(inicial))

  const escolherVariacao = (v: VariacaoNoSite) => {
    setVariacao(v)
    setForma(formaInicial(v))
  }
  const cada = !porPeso && forma.fator > 1 ? precoPorUnidade(forma.precoCentavos, forma.fator) : null
  const rotulo = rotuloDaEscolha(variacoes)
  const { comprimentoMm, larguraMm, alturaMm, capacidadeMl } = variacao.medidas
  const cm = (mm: number) => `${(mm / 10).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} cm`
  const medidas = [
    comprimentoMm ? ["Comprimento", cm(comprimentoMm)] : null,
    larguraMm ? ["Largura", cm(larguraMm)] : null,
    alturaMm ? ["Altura", cm(alturaMm)] : null,
    capacidadeMl ? ["Capacidade", `${capacidadeMl.toLocaleString("pt-BR")} ml`] : null,
  ].filter((m): m is string[] => m !== null)

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-tinta-suave">Código {variacao.codigoInterno}</p>

      <div className="flex flex-wrap items-center gap-4">
        <EtiquetaPreco centavos={forma.precoCentavos} tamanho="grande" cor="sol" inclinada />
        <span className="flex flex-col">
          <span className="text-lg">{forma.nome}</span>
          {cada !== null ? <span className="text-sm text-tinta-suave">{cada} cada unidade</span> : null}
        </span>
      </div>

      {forma.faixas.length ? (
        <section aria-labelledby="faixas" className="flex flex-col gap-1 rounded-3xl bg-lilas p-4">
          <h2 id="faixas" className="px-2 pb-1 font-semibold text-uva">
            Leve mais, pague menos
          </h2>
          <table className="w-full text-left">
            <tbody>
              {[{ quantidadeMinima: 1, precoCentavos: forma.precoCentavos }, ...forma.faixas].map((faixa, i, todas) => {
                const proxima = todas[i + 1]
                const ate = proxima ? `${faixa.quantidadeMinima} a ${proxima.quantidadeMinima - 1}` : `${faixa.quantidadeMinima} ou mais`
                return (
                  <tr key={faixa.quantidadeMinima} className={i === 0 ? "bg-white" : ""}>
                    <td className="rounded-l-xl px-3 py-2">{ate}</td>
                    <td className="rounded-r-xl px-3 py-2 text-right font-bold tabular-nums">{formatarMoeda(faixa.precoCentavos)} cada</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      ) : null}

      {variacoes.length > 1 ? (
        <div role="group" aria-label={rotulo} className="flex flex-col gap-3">
          <p>
            <span className="text-tinta-suave">{rotulo}:</span> <strong>{variacao.nome}</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            {variacoes.map((v) => (
              <Opcao key={v.id} nome={v.nome} escolhida={v.id === variacao.id} esgotada={!v.disponivel} aoEscolher={() => escolherVariacao(v)} />
            ))}
          </div>
        </div>
      ) : null}

      {variacao.formas.length > 1 ? (
        <div role="group" aria-label={porPeso ? "Porção" : "Embalagem"} className="flex flex-col gap-3">
          <p>
            <span className="text-tinta-suave">{porPeso ? "Porção" : "Embalagem"}:</span> <strong>{forma.nome}</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            {variacao.formas.map((f) => (
              <Opcao key={f.id} nome={f.nome} escolhida={f.id === forma.id} esgotada={!f.disponivel} aoEscolher={() => setForma(f)} />
            ))}
          </div>
        </div>
      ) : null}

      {forma.disponivel ? <PorNaSacola key={forma.id} formaId={forma.id} /> : null}

      <ul className="flex flex-col gap-3 rounded-3xl border-[1.5px] border-borda-loja p-5">
        <li className="flex items-center gap-3 font-semibold">
          {forma.disponivel ? (
            <>
              <Check aria-hidden className="size-5 text-menta" strokeWidth={3} /> Tem na loja
            </>
          ) : (
            <>
              <X aria-hidden className="size-5 text-coral" strokeWidth={3} /> Esgotado
            </>
          )}
        </li>
        <li className="flex items-center gap-3">
          <Mail aria-hidden className="size-5 text-magenta" /> Depois do pagamento, separamos e avisamos por e-mail.
        </li>
        <li className="flex items-center gap-3">
          <Store aria-hidden className="size-5 text-magenta" /> A retirada é no balcão da Di Boni.
        </li>
      </ul>

      {medidas.length ? (
        <details className="rounded-3xl bg-nevoa p-5">
          <summary className="cursor-pointer text-lg font-semibold">Medidas</summary>
          <dl className="mt-3 flex flex-col divide-y divide-borda-loja">
            {medidas.map(([nome, valor]) => (
              <div key={nome} className="flex justify-between py-2">
                <dt className="text-tinta-suave">{nome}</dt>
                <dd className="font-semibold">{valor}</dd>
              </div>
            ))}
          </dl>
        </details>
      ) : null}
    </div>
  )
}
