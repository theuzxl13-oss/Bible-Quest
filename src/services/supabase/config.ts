/*
 * Configuração do Supabase (login com Google + save na nuvem).
 * Apenas a URL do projeto e a chave PÚBLICA (anon/publishable) podem existir
 * no frontend, via variáveis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no
 * momento do build (ver .env.example e docs/supabase/CONFIGURACAO_LOGIN_GOOGLE.md).
 * NUNCA coloque a service_role key, o segredo do cliente Google, senhas ou
 * tokens no código do cliente. A segurança real depende das políticas RLS em
 * docs/supabase/login-google.sql.
 *
 * Sem as duas variáveis o jogo funciona como sempre funcionou: convidado,
 * só neste aparelho, e o botão de entrar com Google aparece indisponível.
 */
export interface SupabaseConfig {
  url: string
  anonKey: string
}

export function readSupabaseConfig(env: Record<string, unknown> = import.meta.env): SupabaseConfig | null {
  const rawUrl = typeof env.VITE_SUPABASE_URL === 'string' ? env.VITE_SUPABASE_URL.trim() : ''
  const anonKey = typeof env.VITE_SUPABASE_ANON_KEY === 'string' ? env.VITE_SUPABASE_ANON_KEY.trim() : ''
  if (!rawUrl || !anonKey) return null
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    return null
  }
  const local = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'
  if (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) return null
  // sem barra no fim, para montar os endereços da API sem duplicar "/"
  return { url: rawUrl.replace(/\/+$/, ''), anonKey }
}

export const isBackendConnected = (): boolean => readSupabaseConfig() !== null
