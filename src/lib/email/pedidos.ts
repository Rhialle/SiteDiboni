import "server-only"

import { enderecoDoSite, prefixoDoBanco } from "@/lib/pagamento/mercado-pago"
import { criarClienteAdmin } from "@/lib/supabase/admin"

import { modeloEmail, type EmailPendente } from "./modelos"
import { emailLigado, enviarEmail } from "./resend"

// Manda os e-mails da fila do pedido (P16, P17). Cada um é reservado antes (dois envios ao mesmo
// tempo não repetem) e leva a chave de idempotência; o que falha volta para a fila. Nunca lança: um e-mail não desfaz a mudança do pedido.
export async function enviarEmailsDoPedido(pedidoId: number): Promise<{ enviados: number; falhas: number }> {
  if (!emailLigado()) return { enviados: 0, falhas: 0 }
  const admin = criarClienteAdmin()
  const [{ data, error }, loja] = await Promise.all([
    admin.rpc("reservar_emails", { p_pedido: pedidoId }),
    admin.rpc("vitrine_loja"),
  ])
  if (error) {
    console.error("E-mails do pedido:", error.message)
    return { enviados: 0, falhas: 0 }
  }
  const dadosLoja = { endereco: loja.data?.[0]?.endereco ?? null, horario: loja.data?.[0]?.horario ?? null }
  let enviados = 0
  let falhas = 0
  for (const linha of data ?? []) {
    const email: EmailPendente = {
      id: linha.id,
      tipo: linha.tipo as EmailPendente["tipo"],
      referencia: linha.referencia,
      para: linha.para,
      nome: linha.nome,
      numero: linha.numero,
      codigo: linha.codigo,
      totalCentavos: linha.total_centavos,
      itens: (linha.itens ?? []) as EmailPendente["itens"],
      detalhe: (linha.detalhe ?? {}) as EmailPendente["detalhe"],
    }
    try {
      const { assunto, html } = modeloEmail(email, enderecoDoSite(), dadosLoja)
      await enviarEmail({ para: email.para, assunto, html, chave: `pedido-email-${prefixoDoBanco()}-${email.id}` })
      await admin.rpc("marcar_email", { p_email: email.id, p_enviado: true, p_erro: "" })
      enviados++
    } catch (erro) {
      const mensagem = erro instanceof Error ? erro.message : String(erro)
      console.error(`E-mail ${email.tipo} do pedido nº ${email.numero}:`, mensagem)
      await admin.rpc("marcar_email", { p_email: email.id, p_enviado: false, p_erro: mensagem })
      falhas++
    }
  }
  return { enviados, falhas }
}
