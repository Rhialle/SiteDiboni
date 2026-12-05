import { Selo } from "@/components/ui/selo"

// Situação do pedido do site (P3): magenta para separar, menta para pronto, coral para atrasado,
// neutro para retirado, cancelado e devolvido.
export function SeloPedido({ situacao, atrasado }: { situacao: string; atrasado?: boolean }) {
  if (situacao === "pronto" && atrasado) return <Selo tom="critico">Atrasado</Selo>
  switch (situacao) {
    case "pago":
      return <Selo tom="marca">Para separar</Selo>
    case "pronto":
      return <Selo tom="ok">Pronto</Selo>
    case "retirado":
      return <Selo tom="neutro">Retirado</Selo>
    case "cancelado":
      return <Selo tom="neutro">Cancelado</Selo>
    case "devolvido":
      return <Selo tom="neutro">Devolvido</Selo>
    default:
      return <Selo tom="neutro">Aguardando pagamento</Selo>
  }
}
