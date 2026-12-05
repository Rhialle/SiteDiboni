"use client"

import { Check, Lock } from "lucide-react"
import { useOptimistic, useState, useTransition } from "react"

import { MensagemDeSucesso } from "@/components/mensagem-de-sucesso"
import { MensagemDeErro } from "@/components/tela-de-acesso"
import { Button } from "@/components/ui/button"
import { formatarMoeda } from "@/lib/formatacao"
import { urlDaFoto } from "@/lib/loja/foto"

import { cancelar, entregar, marcarFalta, marcarPronto, marcarSeparado, type EstadoPedido } from "./acoes"

export type ItemDoPedido = {
  id: number
  nome: string
  detalhe: string
  foto: string | null
  quantidade: number
  total_centavos: number
  separado: boolean
  faltou: boolean
  falta_devolvida: boolean
}
type Pedido = { id: number; numero: number; codigo: string }

const VAZIO: EstadoPedido = { erro: "", sucesso: "" }

function Mensagens({ estado }: { estado: EstadoPedido }) {
  return (
    <>
      <MensagemDeErro>{estado.erro}</MensagemDeErro>
      {estado.sucesso ? <MensagemDeSucesso>{estado.sucesso}</MensagemDeSucesso> : null}
    </>
  )
}

// P6, P7, P9: marcar o que foi separado, faltou (administrador) e o pronto que avisa o cliente.
export function ItensParaSeparar({
  pedido,
  itens,
  situacao,
  administrador,
}: {
  pedido: Pedido
  itens: ItemDoPedido[]
  situacao: string
  administrador: boolean
}) {
  const [estado, setEstado] = useState<EstadoPedido>(VAZIO)
  const [enviando, iniciar] = useTransition()
  const [faltaAberta, setFaltaAberta] = useState<number | null>(null)
  // A marca aparece na hora; o servidor confirma depois (e desfaz se recusar).
  const [marcados, marcarNaTela] = useOptimistic(
    new Map(itens.map((i) => [i.id, i.separado])),
    (atual: Map<number, boolean>, [id, valor]: [number, boolean]) => new Map(atual).set(id, valor),
  )
  const separando = situacao === "pago"
  const resolvidos = itens.filter((i) => marcados.get(i.id) || i.faltou).length
  const tudoPronto = resolvidos === itens.length
  const agir = (f: () => Promise<EstadoPedido>) => iniciar(async () => setEstado(await f()))

  return (
    <section aria-labelledby="produtos" className="vidro flex flex-col gap-4 rounded-[28px] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="produtos" className="text-xl font-bold">
          Produtos
        </h2>
        {separando ? <span className="text-sm font-semibold text-ameixa">{resolvidos} de {itens.length} separados</span> : null}
      </div>
      {separando ? (
        <div className="h-2 rounded-full bg-lilas" aria-hidden>
          <div className="h-2 rounded-full bg-magenta transition-[width]" style={{ width: `${(resolvidos / Math.max(itens.length, 1)) * 100}%` }} />
        </div>
      ) : null}
      <ul className="flex flex-col gap-2">
        {itens.map((item) => (
          <li
            key={item.id}
            className={`flex flex-col gap-3 rounded-[20px] p-3 ${marcados.get(item.id) ? "bg-rosa-confeito/60" : item.faltou ? "bg-nevoa" : "bg-white"}`}
          >
            <div className="flex items-center gap-3">
              {separando && !item.faltou ? (
                <span className="relative grid size-11 shrink-0 place-items-center">
                  <input
                    type="checkbox"
                    aria-label={`Separado: ${item.nome}`}
                    checked={marcados.get(item.id) ?? false}
                    onChange={(e) => {
                      const valor = e.target.checked
                      iniciar(async () => {
                        marcarNaTela([item.id, valor])
                        setEstado(await marcarSeparado(pedido, item.id, valor))
                      })
                    }}
                    className="size-8 cursor-pointer appearance-none rounded-[10px] border-2 border-border bg-white outline-none checked:border-magenta checked:bg-magenta focus-visible:ring-4 focus-visible:ring-magenta/30"
                  />
                  {marcados.get(item.id) ? (
                    <Check aria-hidden className="pointer-events-none absolute size-5 text-white" strokeWidth={3} />
                  ) : null}
                </span>
              ) : null}
              <div className="size-14 shrink-0 overflow-hidden rounded-[14px] bg-lilas">
                {item.foto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urlDaFoto(item.foto)} alt="" className="size-full object-contain p-1" />
                ) : null}
              </div>
              <div className={`flex min-w-0 flex-1 flex-col ${item.faltou ? "text-tinta-suave line-through" : ""}`}>
                <span className="font-semibold">{item.nome}</span>
                <span className="text-sm text-tinta-suave">{item.detalhe}</span>
              </div>
              <span className="text-lg font-extrabold tabular-nums">{item.quantidade} ×</span>
              {separando && administrador && !item.faltou ? (
                <Button size="sm" variant="outline" onClick={() => setFaltaAberta(item.id)}>
                  Faltou
                </Button>
              ) : null}
            </div>
            {item.faltou ? (
              <p className="text-sm font-semibold text-coral">
                Faltou · {formatarMoeda(item.total_centavos)} {item.falta_devolvida ? "devolvidos" : "a devolver (devolução pendente)"}
              </p>
            ) : null}
            {faltaAberta === item.id ? (
              <div role="group" aria-label="Confirmar falta" className="flex flex-col gap-2 rounded-2xl border border-coral/50 bg-white p-3 text-sm">
                <p>
                  Faltou {item.nome}? O cliente recebe {formatarMoeda(item.total_centavos)} de volta pelo Mercado Pago.
                </p>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setFaltaAberta(null)}>
                    Voltar
                  </Button>
                  <Button
                    size="sm"
                    disabled={enviando}
                    onClick={() => {
                      setFaltaAberta(null)
                      agir(() => marcarFalta(pedido, item.id))
                    }}
                  >
                    Confirmar falta
                  </Button>
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {separando ? (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={!tudoPronto || enviando}
            onClick={() => agir(() => marcarPronto(pedido))}
            className="min-h-12 rounded-full bg-sol px-6 text-base font-bold text-tinta shadow-[0_4px_0_var(--color-sol-base)] disabled:opacity-45"
          >
            Pronto para retirar · avisar o cliente
          </button>
          {!tudoPronto ? <p className="text-sm text-tinta-suave">Liga quando todos os produtos estiverem marcados (ou marcados como faltou).</p> : null}
        </div>
      ) : null}
      <Mensagens estado={estado} />
    </section>
  )
}

// P12: entregar no balcão, conferindo o número e o nome.
export function Entregar({ pedido, nome }: { pedido: Pedido; nome: string }) {
  const [estado, setEstado] = useState<EstadoPedido>(VAZIO)
  const [enviando, iniciar] = useTransition()
  const [aberto, setAberto] = useState(false)
  return (
    <div className="flex flex-col gap-2">
      {!aberto ? (
        <button
          type="button"
          onClick={() => setAberto(true)}
          className="min-h-12 rounded-full bg-sol px-6 text-base font-bold text-tinta shadow-[0_4px_0_var(--color-sol-base)]"
        >
          Entregar
        </button>
      ) : (
        <div role="group" aria-label="Confirmar entrega" className="vidro flex flex-col gap-3 rounded-3xl p-4">
          <p>
            Confira o número do pedido (nº {pedido.numero}) e o nome de quem vai retirar: <strong>{nome}</strong>.
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setAberto(false)}>
              Voltar
            </Button>
            <Button disabled={enviando} onClick={() => iniciar(async () => setEstado(await entregar(pedido)))}>
              Confirmar entrega
            </Button>
          </div>
        </div>
      )}
      <Mensagens estado={estado} />
    </div>
  )
}

// P13: só o administrador, com motivo e o valor que volta.
export function CancelarEDevolver({ pedido, valorCentavos, itens }: { pedido: Pedido; valorCentavos: number; itens: number }) {
  const [estado, setEstado] = useState<EstadoPedido>(VAZIO)
  const [enviando, iniciar] = useTransition()
  const [aberto, setAberto] = useState(false)
  const [motivo, setMotivo] = useState("")
  return (
    <section aria-label="Só o administrador" className="flex flex-col gap-3 rounded-3xl border-[1.5px] border-dashed border-coral bg-white/50 p-5">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Lock aria-hidden className="size-4 text-coral" /> Só o administrador
      </p>
      {!aberto ? (
        <>
          <p className="text-sm text-tinta-suave">Faltou na prateleira? Marque &quot;Faltou&quot; no item: o cliente recebe de volta só o valor dele.</p>
          <Button variant="outline" onClick={() => setAberto(true)}>
            Cancelar e devolver
          </Button>
        </>
      ) : (
        <div role="group" aria-label="Cancelar e devolver" className="flex flex-col gap-3">
          <p className="font-bold">Cancelar o pedido nº {pedido.numero}?</p>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Motivo
            <textarea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              maxLength={300}
              placeholder="Ex.: o cliente pediu para cancelar"
              className="min-h-20 rounded-2xl border-[1.5px] border-border bg-white p-3 font-normal"
            />
          </label>
          <ul className="list-disc pl-5 text-sm text-tinta-suave">
            <li>{formatarMoeda(valorCentavos)} voltam ao cliente pelo Mercado Pago.</li>
            <li>
              {itens === 1 ? "O produto volta" : `Os ${itens} produtos voltam`} ao estoque, nos mesmos lotes de onde saíram (menos o que faltou).
            </li>
            <li>O cliente recebe o e-mail de pedido cancelado, com o motivo.</li>
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setAberto(false)}>
              Voltar
            </Button>
            <Button
              disabled={enviando}
              className="bg-coral text-tinta hover:bg-coral/90"
              onClick={() => iniciar(async () => setEstado(await cancelar(pedido, motivo)))}
            >
              Cancelar e devolver {formatarMoeda(valorCentavos)}
            </Button>
          </div>
        </div>
      )}
      <Mensagens estado={estado} />
    </section>
  )
}
