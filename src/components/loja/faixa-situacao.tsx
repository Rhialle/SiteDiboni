import { Check } from "lucide-react"

const ETAPAS = ["Pago", "Separando", "Pronto", "Retirado"] as const

// Faixa da situação (P20, Figma "Faixa da situação"): onde o pedido está, da compra à retirada.
export function FaixaSituacao({ situacao }: { situacao: string }) {
  const atual = situacao === "retirado" ? 3 : situacao === "pronto" || situacao === "atrasado" ? 2 : 1
  return (
    <ol aria-label="Situação do pedido" className="grid grid-cols-4 gap-2">
      {ETAPAS.map((etapa, i) => {
        const feita = i < atual
        const agora = i === atual
        return (
          <li key={etapa} aria-current={agora ? "step" : undefined} className="flex flex-col items-center gap-2 text-center">
            <span
              className={`grid size-9 place-items-center rounded-full border-2 text-sm font-bold ${
                feita ? "border-menta bg-menta text-tinta" : agora ? "border-magenta bg-rosa-confeito text-ameixa" : "border-borda-loja bg-white text-tinta-suave"
              }`}
            >
              {feita ? <Check aria-hidden className="size-4" strokeWidth={3} /> : i + 1}
            </span>
            <span className={`text-sm ${agora ? "font-bold text-tinta" : "text-tinta-suave"}`}>{etapa}</span>
          </li>
        )
      })}
    </ol>
  )
}
