import { createClient } from "@supabase/supabase-js"

import { chavePublicavel, urlSupabase } from "./ambiente"
import type { Database } from "./tipos"

// Cliente do site público: sem cookies e sem sessão, com o papel de visitante (anon).
// O visitante não lê tabela nenhuma; só as funções vitrine_* (fase 3.1).
export function criarClientePublico() {
  return createClient<Database>(urlSupabase(), chavePublicavel(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}
