import { createHmac } from "node:crypto"

// A8 (revisão): o endereço de rede só vai ao banco como HMAC com um segredo do servidor; o SHA-256
// puro de um IPv4 se reverte por força bruta.
export function chaveDoEndereco(endereco: string, segredo: string): string {
  return createHmac("sha256", segredo).update(endereco).digest("hex")
}
