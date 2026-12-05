import { formatarMoeda } from "@/lib/formatacao"

// Os quatro e-mails do pedido (P16), como no Figma: 600 px, Rubik com Arial de reserva, um botão só.

export type TipoEmail = "pago" | "pronto" | "cancelado" | "nao_deu"

export type EmailPendente = {
  id: number
  tipo: TipoEmail
  referencia: string
  para: string
  nome: string
  numero: number
  codigo: string
  totalCentavos: number
  itens: { nome: string; detalhe: string; quantidade: number; total_centavos: number; faltou?: boolean }[]
  detalhe: { item?: string; valor_centavos?: number; motivo?: string | null; todos_faltaram?: boolean }
}

export type DadosDaLojaNoEmail = { endereco: string | null; horario: string | null }

export function escaparHtml(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;")
}

const COR = { uva: "#5b1f8e", tinta: "#111a53", suave: "#4a5180", sol: "#ffc83d", nevoa: "#f6f3fc", borda: "#e3daf2" }
const FONTE = "Rubik, Arial, Helvetica, sans-serif"

function paragrafo(html: string): string {
  return `<p style="margin:0 0 16px;font:16px/1.5 ${FONTE};color:${COR.tinta}">${html}</p>`
}

function listaDeItens(e: EmailPendente): string {
  const linhas = e.itens
    .map(
      (i) => `<tr><td style="padding:8px 0;font:15px/1.4 ${FONTE};color:${COR.tinta}${i.faltou ? ";text-decoration:line-through" : ""}">${i.quantidade} × ${escaparHtml(i.nome)}<br>
<span style="color:${COR.suave};font-size:13px">${escaparHtml(i.detalhe)}${i.faltou ? " · faltou, valor devolvido" : ""}</span></td>
<td style="padding:8px 0;text-align:right;font:600 15px ${FONTE};color:${COR.tinta};white-space:nowrap">${formatarMoeda(i.total_centavos)}</td></tr>`,
    )
    .join("")
  return `<table role="presentation" width="100%" style="border-collapse:collapse;border-top:1px solid ${COR.borda};margin:8px 0 20px">${linhas}</table>`
}

export function modeloEmail(e: EmailPendente, site: string, loja: DadosDaLojaNoEmail): { assunto: string; html: string } {
  const nome = escaparHtml(e.nome)
  const n = e.numero
  const valor = formatarMoeda(e.detalhe.valor_centavos ?? e.totalCentavos)
  const lojaHtml = [loja.endereco, loja.horario].filter(Boolean).map((t) => escaparHtml(String(t))).join("<br>")
  let assunto = ""
  let titulo = ""
  let corpo = ""
  switch (e.tipo) {
    case "pago":
      assunto = `Pedido nº ${n} pago: já estamos separando`
      titulo = "Pedido pago!"
      corpo = paragrafo(`Obrigado, ${nome}! Recebemos o pagamento do pedido nº ${n}. Agora é com a gente: avisamos por e-mail quando estiver pronto para retirar.`) + listaDeItens(e)
      break
    case "pronto":
      assunto = `Pedido nº ${n} pronto para retirar`
      titulo = "Pronto para retirar!"
      corpo =
        paragrafo(`${nome}, o pedido nº ${n} está separado. No balcão, diga o número do pedido e o nome de quem vai retirar.`) +
        (lojaHtml ? paragrafo(`<strong>Onde retirar</strong><br>${lojaHtml}`) : "") +
        listaDeItens(e)
      break
    case "cancelado":
      assunto = `Pedido nº ${n} cancelado`
      titulo = "Pedido cancelado"
      corpo =
        paragrafo(`${nome}, o pedido nº ${n} foi cancelado${e.detalhe.motivo ? `: ${escaparHtml(e.detalhe.motivo)}` : "."}`) +
        paragrafo(`Devolvemos ${valor} pelo Mercado Pago. O prazo para aparecer depende do seu banco ou cartão.`)
      break
    case "nao_deu":
      assunto = `Pedido nº ${n}: não deu para separar`
      titulo = "Não deu para separar"
      corpo = e.detalhe.todos_faltaram
        ? paragrafo(`${nome}, sentimos muito. Não deu para separar nenhum produto do seu pedido nº ${n}: eles acabaram na loja. Devolvemos o valor inteiro (${formatarMoeda(e.totalCentavos)}) pelo Mercado Pago.`)
        : e.detalhe.item
        ? paragrafo(`${nome}, faltou <strong>${escaparHtml(e.detalhe.item)}</strong> no seu pedido nº ${n}. Devolvemos ${valor} pelo Mercado Pago, e o resto do pedido continua com você.`)
        : paragrafo(`${nome}, o produto acabou na loja antes da confirmação do pagamento do pedido nº ${n}. Devolvemos o valor inteiro (${valor}) pelo Mercado Pago.`)
      break
  }
  const link = `${site.replace(/\/$/, "")}/pedido/${encodeURIComponent(e.codigo)}`
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:${COR.nevoa}">
<table role="presentation" width="100%" style="background:${COR.nevoa};padding:24px 0"><tr><td align="center">
<table role="presentation" width="600" style="max-width:600px;width:100%;background:#ffffff;border-radius:24px;overflow:hidden">
<tr><td style="background:${COR.uva};padding:24px 32px;font:700 22px ${FONTE};color:#ffffff">Di Boni</td></tr>
<tr><td style="padding:32px">
<h1 style="margin:0 0 16px;font:700 28px/1.2 ${FONTE};color:${COR.uva}">${titulo}</h1>
${corpo}
<a href="${escaparHtml(link)}" style="display:inline-block;background:${COR.sol};color:${COR.tinta};font:600 16px ${FONTE};text-decoration:none;padding:14px 28px;border-radius:999px">Acompanhar meu pedido</a>
</td></tr>
<tr><td style="padding:20px 32px;background:${COR.nevoa};font:13px/1.5 ${FONTE};color:${COR.suave}">Di Boni · Tudo para sua festa em um só lugar</td></tr>
</table></td></tr></table></body></html>`
  return { assunto, html }
}
