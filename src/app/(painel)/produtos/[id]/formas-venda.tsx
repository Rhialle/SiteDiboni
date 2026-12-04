"use client"

import { useActionState, useId, useState, useTransition } from "react"

import { MensagemDeSucesso } from "@/components/mensagem-de-sucesso"
import { MensagemDeErro } from "@/components/tela-de-acesso"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatarMoeda, formatarReais } from "@/lib/formatacao"

import {
  alterarFormaAtiva,
  apagarFaixa,
  salvarCodigoBarrasForma,
  salvarFaixa,
  salvarFormaVenda,
  salvarPorcao,
  salvarPrecoPorcao,
  salvarPrecoPorKg,
  type EstadoFicha,
} from "./acoes"

export type FormaVenda = {
  id: string
  variacao_id: string
  nome: string
  fator: number
  preco_centavos: number
  peso_variavel: boolean
  porcao: boolean
  ativa: boolean
  codigo_barras: string | null
  faixas: { id: string; quantidade_minima: number; preco_centavos: number }[]
}

const INICIAL: EstadoFicha = { erro: "", sucesso: "" }

function Retorno({ estado }: { estado: EstadoFicha }) {
  return (
    <>
      <MensagemDeErro>{estado.erro}</MensagemDeErro>
      {estado.sucesso ? <MensagemDeSucesso>{estado.sucesso}</MensagemDeSucesso> : null}
    </>
  )
}

export function FormasVenda({
  produtoId,
  porPeso,
  variacoes,
  formas,
  podeEditar,
}: {
  produtoId: string
  porPeso: boolean
  variacoes: { id: string; nome: string }[]
  formas: FormaVenda[]
  podeEditar: boolean
}) {
  return (
    <div className="flex flex-col gap-6">
      {variacoes.map((variacao) => {
        const daVariacao = formas.filter((f) => f.variacao_id === variacao.id)
        return (
          <section key={variacao.id} aria-label={`Formas de venda de ${variacao.nome}`} className="flex flex-col gap-3">
            {variacoes.length > 1 ? <h3 className="font-medium">{variacao.nome}</h3> : null}
            {porPeso ? (
              <>
                <PrecoPorKg
                  produtoId={produtoId}
                  variacaoId={variacao.id}
                  granel={daVariacao.find((f) => f.peso_variavel)}
                  podeEditar={podeEditar}
                />
                <div className="flex flex-col gap-2">
                  <h4 className="text-sm font-medium">Porções</h4>
                  <p className="text-sm text-muted-foreground">
                    Pacotes já pesados para o site e o balcão, com preço próprio.
                  </p>
                  {daVariacao
                    .filter((f) => f.porcao)
                    .map((forma) => (
                      <Forma key={forma.id} produtoId={produtoId} forma={forma} podeEditar={podeEditar} />
                    ))}
                  {podeEditar ? <NovaPorcao produtoId={produtoId} variacaoId={variacao.id} /> : null}
                </div>
              </>
            ) : (
              <>
                {daVariacao.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma forma de venda.</p>
                ) : null}
                {daVariacao.map((forma) => (
                  <Forma key={forma.id} produtoId={produtoId} forma={forma} podeEditar={podeEditar} />
                ))}
                {podeEditar ? <NovaForma produtoId={produtoId} variacaoId={variacao.id} /> : null}
              </>
            )}
          </section>
        )
      })}
    </div>
  )
}

function Forma({ produtoId, forma, podeEditar }: { produtoId: string; forma: FormaVenda; podeEditar: boolean }) {
  const id = useId()
  const [estado, acao, enviando] = useActionState(salvarFaixa.bind(null, produtoId, forma.id), INICIAL)
  const [erro, setErro] = useState("")
  const [executando, iniciar] = useTransition()
  const executar = (fazer: () => Promise<EstadoFicha>) => {
    setErro("")
    iniciar(async () => setErro((await fazer()).erro))
  }

  return (
    <fieldset className="flex flex-col gap-2 vidro rounded-2xl p-4 text-sm">
      <legend className="px-1 font-medium">{forma.nome}</legend>
      <p>
        {formatarMoeda(forma.preco_centavos)} · {forma.fator} {forma.porcao ? "g" : "un."} {forma.ativa ? null : <span className="text-muted-foreground">(inativa)</span>}
      </p>
      {podeEditar && forma.porcao ? <PrecoDaPorcao produtoId={produtoId} forma={forma} /> : null}
      {podeEditar ? (
        <CodigoBarrasDaForma produtoId={produtoId} forma={forma} />
      ) : forma.codigo_barras ? (
        <p className="text-muted-foreground">
          Código de barras: <span className="font-mono">{forma.codigo_barras}</span>
        </p>
      ) : null}
      {forma.faixas.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {forma.faixas.map((faixa) => (
            <li key={faixa.id} className="flex items-center gap-2">
              a partir de {faixa.quantidade_minima}: {formatarMoeda(faixa.preco_centavos)}
              {podeEditar ? (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Apagar faixa a partir de ${faixa.quantidade_minima}`}
                  disabled={executando}
                  onClick={() => executar(() => apagarFaixa(produtoId, faixa.id))}
                >
                  ×
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {podeEditar ? (
        <>
          <form action={acao} className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-1">
              <Label htmlFor={`${id}-qtd`}>A partir de</Label>
              <Input id={`${id}-qtd`} name="quantidade_minima" inputMode="numeric" required className="w-24" />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`${id}-preco`}>Preço da faixa (R$)</Label>
              <Input id={`${id}-preco`} name="preco" inputMode="decimal" required className="w-28" />
            </div>
            <Button type="submit" size="sm" variant="outline" disabled={enviando}>
              Adicionar faixa
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={executando}
              onClick={() => executar(() => alterarFormaAtiva(produtoId, forma.id, !forma.ativa))}
            >
              {forma.ativa ? "Inativar forma" : "Reativar forma"}
            </Button>
          </form>
          <Retorno estado={{ erro: estado.erro || erro, sucesso: "" }} />
        </>
      ) : null}
    </fieldset>
  )
}

function PrecoDaPorcao({ produtoId, forma }: { produtoId: string; forma: FormaVenda }) {
  const id = useId()
  const [estado, acao, enviando] = useActionState(salvarPrecoPorcao.bind(null, produtoId, forma.id), INICIAL)

  return (
    <form action={acao} className="flex flex-wrap items-end gap-2">
      <div className="flex flex-col gap-1">
        <Label htmlFor={`${id}-preco`}>Novo preço (R$)</Label>
        <Input
          id={`${id}-preco`}
          name="preco"
          inputMode="decimal"
          required
          defaultValue={formatarReais(forma.preco_centavos)}
          className="w-28"
        />
      </div>
      <Button type="submit" size="sm" variant="outline" disabled={enviando}>
        Salvar preço
      </Button>
      <div className="w-full">
        <Retorno estado={estado} />
      </div>
    </form>
  )
}

function CodigoBarrasDaForma({ produtoId, forma }: { produtoId: string; forma: FormaVenda }) {
  const id = useId()
  const [estado, acao, enviando] = useActionState(salvarCodigoBarrasForma.bind(null, produtoId, forma.id), INICIAL)

  return (
    <form action={acao} className="flex flex-wrap items-end gap-2">
      <div className="flex flex-col gap-1">
        <Label htmlFor={`${id}-codigo`}>Código de barras da forma</Label>
        <Input
          id={`${id}-codigo`}
          name="codigo_barras"
          inputMode="numeric"
          defaultValue={forma.codigo_barras ?? ""}
          placeholder="O do pacote ou da caixa"
          className="w-52 font-mono"
        />
      </div>
      <Button type="submit" size="sm" variant="outline" disabled={enviando}>
        Salvar código
      </Button>
      <div className="w-full">
        <Retorno estado={estado} />
      </div>
    </form>
  )
}

function NovaForma({ produtoId, variacaoId }: { produtoId: string; variacaoId: string }) {
  const id = useId()
  const [estado, acao, enviando] = useActionState(salvarFormaVenda.bind(null, produtoId, variacaoId), INICIAL)

  return (
    <form action={acao} className="flex flex-wrap items-end gap-2 text-sm">
      <div className="flex flex-col gap-1">
        <Label htmlFor={`${id}-nome`}>Nome da forma</Label>
        <Input id={`${id}-nome`} name="nome" required placeholder="Pacote com 100" className="w-44" />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={`${id}-fator`}>Quantidade na forma</Label>
        <Input id={`${id}-fator`} name="fator" inputMode="numeric" required className="w-28" />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={`${id}-preco`}>Preço (R$)</Label>
        <Input id={`${id}-preco`} name="preco" inputMode="decimal" required className="w-28" />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={`${id}-codigo`}>Código de barras (opcional)</Label>
        <Input id={`${id}-codigo`} name="codigo_barras" inputMode="numeric" className="w-44 font-mono" />
      </div>
      <Button type="submit" size="sm" disabled={enviando}>
        Adicionar forma
      </Button>
      <div className="w-full">
        <Retorno estado={estado} />
      </div>
    </form>
  )
}

function NovaPorcao({ produtoId, variacaoId }: { produtoId: string; variacaoId: string }) {
  const id = useId()
  const [estado, acao, enviando] = useActionState(salvarPorcao.bind(null, produtoId, variacaoId), INICIAL)

  return (
    <form action={acao} className="flex flex-wrap items-end gap-2 text-sm">
      <div className="flex flex-col gap-1">
        <Label htmlFor={`${id}-nome`}>Nome da porção</Label>
        <Input id={`${id}-nome`} name="nome" required placeholder="Porção de 100 g" className="w-44" />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={`${id}-gramas`}>Gramas</Label>
        <Input id={`${id}-gramas`} name="gramas" inputMode="numeric" required className="w-24" />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={`${id}-preco`}>Preço da porção (R$)</Label>
        <Input id={`${id}-preco`} name="preco" inputMode="decimal" required className="w-28" />
      </div>
      <Button type="submit" size="sm" disabled={enviando}>
        Adicionar porção
      </Button>
      <div className="w-full">
        <Retorno estado={estado} />
      </div>
    </form>
  )
}

function PrecoPorKg({
  produtoId,
  variacaoId,
  granel,
  podeEditar,
}: {
  produtoId: string
  variacaoId: string
  granel: FormaVenda | undefined
  podeEditar: boolean
}) {
  const id = useId()
  const [estado, acao, enviando] = useActionState(salvarPrecoPorKg.bind(null, produtoId, variacaoId), INICIAL)

  if (!podeEditar) {
    return <p className="text-sm">{granel ? `${formatarMoeda(granel.preco_centavos)}/kg` : "Sem preço por kg."}</p>
  }

  return (
    <form action={acao} className="flex flex-wrap items-end gap-2 text-sm">
      <div className="flex flex-col gap-1">
        <Label htmlFor={`${id}-preco`}>Preço por kg (R$)</Label>
        <Input
          id={`${id}-preco`}
          name="preco"
          inputMode="decimal"
          required
          defaultValue={granel ? formatarReais(granel.preco_centavos) : ""}
          className="w-32"
        />
      </div>
      <Button type="submit" size="sm" disabled={enviando}>
        Salvar preço por kg
      </Button>
      <div className="w-full">
        <Retorno estado={estado} />
      </div>
    </form>
  )
}
