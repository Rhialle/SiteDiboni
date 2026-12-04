const reaisComMilesimos = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 3,
})

// Preço de cada unidade de uma embalagem ("R$ 0,035"). Nulo quando fica abaixo de R$ 0,001,
// para nunca mostrar "R$ 0,00 cada".
export function precoPorUnidade(centavos: number, fator: number): string | null {
  const reais = centavos / 100 / fator
  if (reais < 0.001) return null
  return reaisComMilesimos.format(reais)
}
