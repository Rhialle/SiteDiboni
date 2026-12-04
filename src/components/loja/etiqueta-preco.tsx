import { formatarMoeda } from "@/lib/formatacao"

// O preço como na etiqueta da prateleira: furo à esquerda, cantos 14 px e 6 px.
export function EtiquetaPreco({
  centavos,
  tamanho = "normal",
  cor = "branca",
  inclinada = false,
  className = "",
}: {
  centavos: number
  tamanho?: "normal" | "grande"
  cor?: "branca" | "sol"
  inclinada?: boolean
  className?: string
}) {
  const grande = tamanho === "grande"
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-l-[14px] rounded-r-[6px] font-extrabold text-tinta tabular-nums ${
        cor === "sol" ? "bg-sol shadow-[0_3px_0_var(--color-sol-base)]" : "bg-white shadow-[0_6px_16px_-8px_rgb(17_26_83/0.45)]"
      } ${grande ? "py-2 pr-5 pl-3 text-2xl sm:text-3xl" : "py-1 pr-3 pl-2 text-sm"} ${inclinada ? "-rotate-3" : ""} ${className}`}
    >
      <span aria-hidden className={`shrink-0 rounded-full bg-borda-loja ${grande ? "size-3" : "size-2"}`} />
      {formatarMoeda(centavos)}
    </span>
  )
}
