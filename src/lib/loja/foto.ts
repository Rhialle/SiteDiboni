import { urlSupabase } from "@/lib/supabase/ambiente"

// Endereço público da foto no bucket fotos-produtos (serve no servidor e no navegador).
export function urlDaFoto(caminho: string): string {
  return `${urlSupabase()}/storage/v1/object/public/fotos-produtos/${caminho}`
}
