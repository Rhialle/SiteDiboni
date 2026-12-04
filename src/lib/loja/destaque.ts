// Divide um nome em partes para destacar o trecho buscado, sem ligar para acento nem maiúscula.
export function partesComDestaque(nome: string, termo: string): { texto: string; destaque: boolean }[] {
  const simples = (c: string) => c.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  const procurado = Array.from(termo.trim()).map(simples).join("")
  if (!procurado) return [{ texto: nome, destaque: false }]
  const letras = Array.from(nome)
  const normalizado = letras.map(simples)
  for (let i = 0; i < letras.length; i++) {
    let j = i
    let lido = ""
    while (j < letras.length && lido.length < procurado.length) lido += normalizado[j++]
    if (lido === procurado) {
      return [
        { texto: letras.slice(0, i).join(""), destaque: false },
        { texto: letras.slice(i, j).join(""), destaque: true },
        { texto: letras.slice(j).join(""), destaque: false },
      ].filter((p) => p.texto)
    }
  }
  return [{ texto: nome, destaque: false }]
}
