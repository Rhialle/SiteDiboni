import { Clock } from "lucide-react"
import Link from "next/link"
import { Suspense } from "react"

import { MolduraDeLista } from "@/components/painel/moldura"
import { SeloPedido } from "@/components/painel/selo-pedido"
import { exigirUsuario } from "@/lib/auth/sessao"
import { formatarDataHora, formatarMoeda } from "@/lib/formatacao"
import { criarClienteServidor } from "@/lib/supabase/servidor"

const ABAS = [
  { aba: "separar", rotulo: "Para separar" },
  { aba: "prontos", rotulo: "Prontos" },
  { aba: "atrasados", rotulo: "Atrasados" },
  { aba: "retirados", rotulo: "Retirados" },
  { aba: "cancelados", rotulo: "Cancelados" },
] as const
type Aba = (typeof ABAS)[number]["aba"]

// Tela Pedidos (P3): os pedidos pagos no site, por aba.
export default function PaginaPedidos({ searchParams }: PageProps<"/pedidos">) {
  return (
    <Suspense fallback={<MolduraDeLista colunas={7} />}>
      <Pedidos searchParams={searchParams} />
    </Suspense>
  )
}

async function Pedidos({ searchParams }: Pick<PageProps<"/pedidos">, "searchParams">) {
  const pedida = (await searchParams).aba
  const aba: Aba = ABAS.some((a) => a.aba === pedida) ? (pedida as Aba) : "separar"
  const supabase = await criarClienteServidor()
  const [usuario, lista, contagens, faltas] = await Promise.all([
    exigirUsuario(),
    supabase.rpc("pedidos_do_painel", { p_aba: aba }),
    supabase.rpc("contagens_pedidos").single(),
    supabase.rpc("faltas_do_site"),
  ])
  if (lista.error) throw lista.error
  if (contagens.error) throw contagens.error
  const administrador = usuario.papel === "administrador"
  const numeros: Partial<Record<Aba, number>> = {
    separar: contagens.data.separar,
    prontos: contagens.data.prontos,
    atrasados: contagens.data.atrasados,
  }
  const quantasFaltas = administrador && !faltas.error ? (faltas.data ?? []).length : 0
  const pedidos = lista.data ?? []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold sm:text-4xl">Pedidos</h1>
          <p className="text-sm text-muted-foreground">Pedidos pagos no site. Separe, avise o cliente e entregue no balcão.</p>
        </div>
        {quantasFaltas > 0 ? (
          <Link href="/pedidos/faltas" className="link-pilula">
            Faltas para conferir ({quantasFaltas})
          </Link>
        ) : null}
      </div>

      <nav aria-label="Abas dos pedidos" className="flex flex-wrap gap-2">
        {ABAS.map((a) => {
          const ativa = a.aba === aba
          const n = numeros[a.aba]
          return (
            <Link
              key={a.aba}
              href={a.aba === "separar" ? "/pedidos" : `/pedidos?aba=${a.aba}`}
              aria-current={ativa ? "page" : undefined}
              className={`flex min-h-11 items-center gap-2 rounded-full border-[1.5px] px-4 font-semibold ${
                ativa
                  ? "border-magenta bg-magenta text-white"
                  : a.aba === "atrasados" && n
                    ? "border-coral bg-white text-tinta"
                    : "border-border bg-white/70 text-tinta"
              }`}
            >
              {a.rotulo}
              {n !== undefined ? (
                <span
                  className={`rounded-full px-2 text-sm font-bold ${ativa ? "bg-sol text-tinta" : a.aba === "atrasados" && n ? "bg-coral text-tinta" : "bg-lilas text-tinta"}`}
                >
                  {n}
                </span>
              ) : null}
            </Link>
          )
        })}
      </nav>

      {pedidos.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum pedido aqui.</p>
      ) : (
        <div className="tabela-vidro overflow-x-auto">
          <table aria-label="Pedidos" className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Pedido</th>
                <th className="px-4 py-3 font-medium">Quem retira</th>
                <th className="px-4 py-3 font-medium">Itens</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Pago em</th>
                <th className="px-4 py-3 font-medium">Situação</th>
                <th className="px-4 py-3 text-right font-medium">Ação</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((p) => (
                <tr key={p.id} className={`border-t ${p.atrasado ? "bg-rosa-confeito/60" : ""}`}>
                  <td className="px-4 py-3 font-bold">nº {p.numero}</td>
                  <td className="px-4 py-3">{p.cliente_nome}</td>
                  <td className="px-4 py-3">{p.itens} {p.itens === 1 ? "item" : "itens"}</td>
                  <td className="px-4 py-3 tabular-nums">{formatarMoeda(p.total_centavos)}</td>
                  <td className="px-4 py-3">{p.pago_em ? formatarDataHora(p.pago_em) : "—"}</td>
                  <td className="px-4 py-3">
                    <SeloPedido situacao={p.situacao} atrasado={p.atrasado} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/pedidos/${p.numero}`}
                      className={
                        p.situacao === "pago" || p.situacao === "pronto"
                          ? "inline-flex min-h-10 items-center rounded-full bg-sol px-4 font-semibold text-tinta shadow-[0_3px_0_var(--color-sol-base)]"
                          : "link-pilula"
                      }
                    >
                      {p.situacao === "pago" ? "Separar" : p.situacao === "pronto" ? "Entregar" : "Abrir"}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock aria-hidden className="size-4 text-magenta" />
        Pronto há mais de 7 dias fica Atrasado. Cancelar e devolver é decisão do administrador.
      </p>
    </div>
  )
}
