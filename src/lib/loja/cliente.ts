import { MENSAGENS } from "@/lib/mensagens"

// Dados de quem vai retirar (S5): a mesma conferência que o banco faz em criar_pedido.

export type Cliente = { nome: string; email: string; celular: string; cpf: string }
export type DadosCliente = { nome: string; email: string; celular: string; cpf: string; aceitou: boolean }
type Campo = keyof DadosCliente

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export function cpfValido(cpf: string): boolean {
  const d = cpf.replace(/\D/g, "")
  if (!/^\d{11}$/.test(d) || /^(\d)\1{10}$/.test(d)) return false
  const digito = (ate: number) => {
    let soma = 0
    for (let i = 0; i < ate; i++) soma += Number(d[i]) * (ate + 1 - i)
    const resto = (soma * 10) % 11
    return resto === 10 ? 0 : resto
  }
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10])
}

export function validarCliente(dados: DadosCliente): { ok: true; cliente: Cliente } | { ok: false; erros: Partial<Record<Campo, string>> } {
  const nome = dados.nome.trim().replace(/\s+/g, " ")
  const email = dados.email.trim().toLowerCase()
  const celular = dados.celular.replace(/\D/g, "")
  const cpf = dados.cpf.replace(/\D/g, "")
  const erros: Partial<Record<Campo, string>> = {}

  if (nome.length < 2 || nome.length > 100) erros.nome = MENSAGENS.nomeRetirada
  if (!email.includes("@")) erros.email = MENSAGENS.emailSemArroba
  else if (email.length > 200 || !EMAIL.test(email)) erros.email = MENSAGENS.emailInvalido
  if (!/^\d{10,11}$/.test(celular)) erros.celular = MENSAGENS.celularComDdd
  if (!cpfValido(cpf)) erros.cpf = MENSAGENS.cpfInvalido
  if (!dados.aceitou) erros.aceitou = MENSAGENS.aceitePolitica

  return Object.keys(erros).length ? { ok: false, erros } : { ok: true, cliente: { nome, email, celular, cpf } }
}
