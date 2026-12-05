// A6 (revisão): a referência que volta do Mercado Pago. O código do pedido vale sempre; a numérica
// antiga só fora da produção (o banco de produção nasce sem pedidos numerados assim, e um pagamento
// de outra origem com número não pode ser ligado a um pedido). Qualquer outra coisa é de outro sistema.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function lerReferencia(
  referencia: string,
  ambiente: Record<string, string | undefined> = process.env,
): { id: number } | { codigo: string } | null {
  if (UUID.test(referencia)) return { codigo: referencia }
  if (/^\d{1,15}$/.test(referencia) && ambiente.AMBIENTE !== "producao") return { id: Number(referencia) }
  return null
}
