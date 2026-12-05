import { notFound } from "next/navigation"
import { Suspense } from "react"

import { MolduraDeLista } from "@/components/painel/moldura"
import { exigirUsuario } from "@/lib/auth/sessao"
import { formatarDataHora } from "@/lib/formatacao"
import { criarClienteServidor } from "@/lib/supabase/servidor"

import { ConferirFalta } from "./conferir-falta"

// P10: o que faltou na prateleira nos pedidos do site, para o administrador conferir o estoque.
export default function PaginaFaltas() {
  return (
    <Suspense fallback={<MolduraDeLista colunas={5} />}>
      <Faltas />
    </Suspense>
  )
}

async function Faltas() {
  const usuario = await exigirUsuario()
  if (usuario.papel !== "administrador") notFound()
  const supabase = await criarClienteServidor()
  const { data, error } = await supabase.rpc("faltas_do_site")
  if (error) throw error
  const faltas = data ?? []
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold sm:text-4xl">Faltas para conferir</h1>
        <p className="text-sm text-muted-foreground">O produto faltou na prateleira: confira o estoque dele.</p>
      </div>
      {faltas.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma falta para conferir.</p>
      ) : (
        <div className="tabela-vidro overflow-x-auto">
          <table aria-label="Faltas" className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Pedido</th>
                <th className="px-4 py-3 font-medium">Produto</th>
                <th className="px-4 py-3 font-medium">Quantidade</th>
                <th className="px-4 py-3 font-medium">Quando</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {faltas.map((f) => (
                <tr key={f.item_id} className="border-t">
                  <td className="px-4 py-3">nº {f.numero}</td>
                  <td className="px-4 py-3">
                    {f.produto}
                    <span className="block text-muted-foreground">{f.detalhe}</span>
                  </td>
                  <td className="px-4 py-3">{f.quantidade}</td>
                  <td className="px-4 py-3">{formatarDataHora(f.faltou_em)}</td>
                  <td className="px-4 py-3 text-right">
                    <ConferirFalta itemId={f.item_id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
