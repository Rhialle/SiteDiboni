"use client"

import { useActionState } from "react"

import { procurarPedido } from "./acoes"

const campo = "h-13 rounded-2xl border-[1.5px] border-borda-loja bg-white px-4 text-lg outline-none focus:border-magenta focus:ring-4 focus:ring-magenta/20"

export function FormularioProcurar() {
  const [estado, acao, enviando] = useActionState(procurarPedido, { erro: "" })
  return (
    <form action={acao} className="flex flex-col gap-4 rounded-[28px] bg-white p-6 shadow-[0_10px_30px_-18px_rgb(17_26_83/0.35)]">
      <label className="flex flex-col gap-1.5 font-semibold text-tinta">
        Número do pedido
        <input name="numero" inputMode="numeric" required className={campo} />
      </label>
      <label className="flex flex-col gap-1.5 font-semibold text-tinta">
        E-mail da compra
        <input name="email" type="email" required autoComplete="email" className={campo} />
      </label>
      {estado.erro ? (
        <p role="alert" className="font-semibold text-coral">
          {estado.erro}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={enviando}
        className="min-h-13 rounded-full bg-sol px-6 text-lg font-bold text-tinta shadow-[0_4px_0_var(--color-sol-base)] disabled:opacity-70"
      >
        Ver meu pedido
      </button>
    </form>
  )
}
