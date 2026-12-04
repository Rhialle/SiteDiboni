// Endereços públicos da loja: nome legível para o Google e um prefixo do id, que é o que vale
// (o nome pode mudar sem quebrar links antigos).

function slug(nome: string, reserva: string): string {
  const limpo = nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "")
  return limpo || reserva
}

export function enderecoProduto(prefixo: string, nome: string): string {
  return `/produto/${slug(nome, "produto")}-${prefixo}`
}

export function enderecoSecao(prefixo: string, nome: string): string {
  return `/secao/${slug(nome, "secao")}-${prefixo}`
}

export function prefixoDoEndereco(parametro: string): string | null {
  return /-([0-9a-f]{8})$/.exec(parametro)?.[1] ?? null
}
