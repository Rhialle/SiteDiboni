// Modo de teste: botões que entram sem senha, numa conta de teste, enquanto a variável
// ENTRADA_DE_TESTE=1 estiver na Vercel. Qualquer pessoa com o endereço entra; por isso, com o modo
// ligado, nada de dados reais. Desligar (apagar a variável) antes de a loja usar de verdade.

export type PapelDeTeste = "administrador" | "funcionario"

// Endereços .test nunca recebem e-mail.
export const CONTAS_DE_TESTE: Record<PapelDeTeste, { email: string; nome: string }> = {
  administrador: { email: "admin.teste@diboni.test", nome: "Administrador de teste" },
  funcionario: { email: "funcionaria.teste@diboni.test", nome: "Funcionária de teste" },
}

// Os bancos onde o modo de teste pode ligar: o local (testes) e o de teste na nuvem. Se o banco de
// teste for recriado, o novo identificador entra aqui.
const BANCOS_DE_TESTE = ["koptsxaddudfbkmeacpo"]

function bancoDeTeste(url: string | undefined): boolean {
  if (!url) return true
  try {
    const host = new URL(url).hostname
    return host === "localhost" || /^[\d.]+$/.test(host) || BANCOS_DE_TESTE.includes(host.split(".")[0])
  } catch {
    return false
  }
}

// Em produção (AMBIENTE=producao, fase 3.4), ou apontando para qualquer banco que não é o de teste,
// fica desligada de vez, mesmo se a variável ficar esquecida.
export function entradaDeTesteLigada(ambiente: Record<string, string | undefined> = process.env): boolean {
  return ambiente.ENTRADA_DE_TESTE === "1" && ambiente.AMBIENTE !== "producao" && bancoDeTeste(ambiente.NEXT_PUBLIC_SUPABASE_URL)
}
