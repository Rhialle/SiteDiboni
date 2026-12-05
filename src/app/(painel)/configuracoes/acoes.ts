"use server"

import { revalidatePath } from "next/cache"

import { exigirAdministrador } from "@/lib/auth/sessao"
import { reaisParaCentavos } from "@/lib/formatacao"
import { MENSAGENS } from "@/lib/mensagens"
import { criarClienteServidor } from "@/lib/supabase/servidor"
import { cnpjValido, normalizarCnpj } from "@/lib/validacao/cnpj"
import { lerDiasDeAlerta } from "@/lib/validacao/dias-alerta"

export type ValoresConfiguracoes = {
  cnpj: string
  limite: string
  dias: string
  desconto: string
  cupom: string
  validadeSite: string
  endereco: string
  horario: string
  contato: string
  razaoSocial: string
}

export type EstadoConfiguracoes = {
  erro: string
  sucesso: string
  // O que a pessoa digitou, para não sumir quando houver erro.
  valores: ValoresConfiguracoes | null
}

export async function salvarConfiguracoes(
  _estado: EstadoConfiguracoes,
  formData: FormData,
): Promise<EstadoConfiguracoes> {
  await exigirAdministrador()

  const valores: ValoresConfiguracoes = {
    cnpj: String(formData.get("cnpj") ?? "").trim(),
    limite: String(formData.get("limite") ?? "").trim(),
    dias: String(formData.get("dias") ?? "").trim(),
    desconto: String(formData.get("desconto") ?? "").trim(),
    cupom: String(formData.get("cupom") ?? "80").trim(),
    validadeSite: String(formData.get("validade_site") ?? "30").trim(),
    endereco: String(formData.get("endereco") ?? "").trim(),
    horario: String(formData.get("horario") ?? "").trim(),
    contato: String(formData.get("contato") ?? "").trim(),
    razaoSocial: String(formData.get("razao_social") ?? "").trim().replace(/\s+/g, " "),
  }
  const falha = (erro: string): EstadoConfiguracoes => ({ erro, sucesso: "", valores })

  const cnpj = valores.cnpj ? normalizarCnpj(valores.cnpj) : null
  if (cnpj && !cnpjValido(cnpj)) return falha(MENSAGENS.cnpjInvalido)

  let limite: number
  let dias: number[]
  try {
    limite = reaisParaCentavos(valores.limite)
  } catch {
    return falha(MENSAGENS.limiteInvalido)
  }
  try {
    dias = lerDiasDeAlerta(valores.dias)
  } catch {
    return falha(MENSAGENS.diasInvalidos)
  }

  const desconto = Number(valores.desconto)
  if (!/^\d{1,3}$/.test(valores.desconto) || desconto > 100) return falha(MENSAGENS.limiteDescontoInvalido)
  const cupom = Number(valores.cupom)
  if (cupom !== 58 && cupom !== 80) return falha(MENSAGENS.acaoFalhou)
  const validadeSite = Number(valores.validadeSite)
  if (!/^\d{1,3}$/.test(valores.validadeSite) || validadeSite > 365) return falha(MENSAGENS.diasValidadeSiteInvalidos)
  if ([valores.endereco, valores.horario, valores.contato].some((t) => t.length > 200)) {
    return falha(MENSAGENS.textoLojaLongo)
  }
  if (valores.razaoSocial && (valores.razaoSocial.length < 2 || valores.razaoSocial.length > 160)) {
    return falha(MENSAGENS.razaoSocialInvalida)
  }

  const supabase = await criarClienteServidor()
  const { error } = await supabase
    .from("configuracoes")
    .update({
      cnpj_loja: cnpj,
      limite_ajuste_centavos: limite,
      dias_alerta_validade: dias,
      limite_desconto_percentual: desconto,
      largura_cupom_mm: cupom,
      dias_validade_minima_site: validadeSite,
      loja_endereco: valores.endereco || null,
      loja_horario: valores.horario || null,
      loja_contato: valores.contato || null,
      loja_razao_social: valores.razaoSocial || null,
    })
    .eq("id", 1)
  if (error) return falha(MENSAGENS.acaoFalhou)

  revalidatePath("/configuracoes")
  return { erro: "", sucesso: MENSAGENS.configuracoesSalvas, valores: null }
}
