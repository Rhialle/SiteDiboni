import "server-only"

// E-mails do pedido pelo Resend (P16, P18). A chave fica só no servidor, numa variável que o usuário
// cola na Vercel; nos testes, RESEND_API_URL aponta para o Resend de mentira.

export function emailLigado(): boolean {
  return Boolean(process.env.RESEND_API_KEY)
}

export async function enviarEmail(m: { para: string; assunto: string; html: string; chave?: string }): Promise<void> {
  const chave = process.env.RESEND_API_KEY
  if (!chave) throw new Error("Resend sem chave")
  const base = (process.env.RESEND_API_URL || "https://api.resend.com").replace(/\/$/, "")
  const resposta = await fetch(`${base}/emails`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${chave}`,
      "Content-Type": "application/json",
      ...(m.chave ? { "Idempotency-Key": m.chave } : {}),
    },
    body: JSON.stringify({
      from: process.env.EMAIL_REMETENTE || "Di Boni <onboarding@resend.dev>",
      to: [m.para],
      subject: m.assunto,
      html: m.html,
    }),
    cache: "no-store",
    // Um serviço pendurado não pode prender a tela: desiste em 8 s e tenta de novo depois.
    signal: AbortSignal.timeout(8000),
  })
  if (!resposta.ok) throw new Error(`Resend recusou o e-mail (HTTP ${resposta.status})`)
}
