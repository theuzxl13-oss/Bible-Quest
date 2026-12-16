import type { KeyValueStore } from '../storage/keyValueStore'
import { STORAGE_PREFIX } from '../storage/repositories'
import { readSupabaseConfig, type SupabaseConfig } from '../supabase/config'
import { parseCloudSave, type CloudSave, type SaveTimestamps } from './save'

/*
 * Cliente mínimo do Supabase com `fetch` (sem dependência nova):
 * - Auth REST: login com Google via OAuth + PKCE, troca do código por sessão,
 *   renovação (refresh) e sair;
 * - PostgREST: ler/gravar o save do jogador (tabela player_saves, RLS só dono)
 *   e chamar a função que apaga a própria conta.
 *
 * A chave usada é a pública (anon/publishable). Ela não dá acesso a nada
 * sozinha: quem manda é o token do jogador + as políticas RLS do banco
 * (docs/supabase/login-google.sql). A service_role nunca entra no cliente.
 *
 * Sem VITE_SUPABASE_URL/VITE_SUPABASE_ANON_KEY o cliente fica desligado e o
 * jogo segue como convidado, só neste aparelho.
 */

export const ANDROID_AUTH_REDIRECT = 'com.kzanntech.biblequest://auth-callback'

const SESSION_KEY = `${STORAGE_PREFIX}cloud-session`
const PKCE_KEY = `${STORAGE_PREFIX}cloud-pkce`
const META_KEY = `${STORAGE_PREFIX}cloud-sync-meta`
const PKCE_MAX_AGE_MS = 30 * 60 * 1000

export interface CloudUser {
  id: string
  email: string | null
  name: string | null
  avatarUrl: string | null
}

export interface CloudSession {
  accessToken: string
  refreshToken: string
  /** Epoch em segundos. */
  expiresAt: number
  user: CloudUser
}

export interface CloudSyncMeta extends SaveTimestamps {
  userId: string | null
  lastSyncedAt: string | null
  /** Há alteração local ainda não confirmada na nuvem. */
  dirty: boolean
}

export class CloudError extends Error {
  constructor(
    message: string,
    readonly status: number | null = null,
    readonly offline = false,
  ) {
    super(message)
    this.name = 'CloudError'
  }
}

type FetchFn = typeof fetch

export interface CloudClientOptions {
  fetchFn?: FetchFn
  now?: () => Date
  /** Só para testes sem WebCrypto; no jogo usa crypto.subtle (SHA-256). */
  digest?: (text: string) => Promise<string>
}

function base64Url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function randomVerifier(): string {
  const bytes = new Uint8Array(48)
  crypto.getRandomValues(bytes)
  return base64Url(bytes)
}

export async function pkceChallenge(verifier: string, digest?: (text: string) => Promise<string>): Promise<string> {
  if (digest) return digest(verifier)
  if (!crypto?.subtle) throw new CloudError('Este navegador não oferece a criptografia necessária para entrar com Google.')
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return base64Url(new Uint8Array(hash))
}

/**
 * Endereço de retorno do login na web: a página estática `auth/callback/`
 * ao lado do jogo (funciona na raiz, em subpasta do GitHub Pages e na prévia).
 * O jogo usa HashRouter, então o retorno NÃO pode ser uma rota `#/...`:
 * o Supabase devolve `?code=...` e a página estática repassa para a rota.
 */
export function webRedirectUrl(loc: { origin: string; pathname: string }): string {
  const base = loc.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/')
  return `${loc.origin}${base}auth/callback/`
}

export interface AuthCallbackParams {
  code: string | null
  error: string | null
}

/** Lê `code`/`error` de um retorno web ou do deep link do Android. */
export function parseAuthCallback(rawUrl: string): AuthCallbackParams {
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    return { code: null, error: 'Endereço de retorno inválido.' }
  }
  const fromSearch = url.searchParams
  const hash = url.hash.replace(/^#/, '')
  const fromHash = new URLSearchParams(hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : hash)
  const get = (k: string) => fromSearch.get(k) ?? fromHash.get(k)
  const error = get('error_description') ?? get('error')
  return { code: get('code'), error: error ? decodeURIComponent(error.replace(/\+/g, ' ')) : null }
}

function userFrom(raw: unknown): CloudUser | null {
  if (!raw || typeof raw !== 'object') return null
  const u = raw as Record<string, unknown>
  if (typeof u.id !== 'string' || !u.id) return null
  const meta = (u.user_metadata && typeof u.user_metadata === 'object' ? u.user_metadata : {}) as Record<string, unknown>
  const text = (v: unknown) => (typeof v === 'string' && v ? v : null)
  return {
    id: u.id,
    email: text(u.email),
    name: text(meta.full_name) ?? text(meta.name),
    avatarUrl: text(meta.avatar_url) ?? text(meta.picture),
  }
}

export class SupabaseCloudClient {
  readonly config: SupabaseConfig | null
  private fetchFn: FetchFn
  private now: () => Date
  private digest?: (text: string) => Promise<string>

  constructor(
    private store: KeyValueStore,
    config: SupabaseConfig | null = readSupabaseConfig(),
    options: CloudClientOptions = {},
  ) {
    this.config = config
    this.fetchFn = options.fetchFn ?? ((...args) => fetch(...args))
    this.now = options.now ?? (() => new Date())
    this.digest = options.digest
  }

  get configured(): boolean {
    return this.config !== null
  }

  private requireConfig(): SupabaseConfig {
    if (!this.config) throw new CloudError('O login com Google ainda não foi configurado nesta versão.')
    return this.config
  }

  // ---------- sessão e metadados locais ----------

  session(): CloudSession | null {
    const raw = this.store.get(SESSION_KEY)
    if (!raw) return null
    try {
      const s = JSON.parse(raw) as Partial<CloudSession>
      if (!s.accessToken || !s.refreshToken || !s.user?.id) return null
      return s as CloudSession
    } catch {
      return null
    }
  }

  private saveSession(session: CloudSession | null) {
    if (session) this.store.set(SESSION_KEY, JSON.stringify(session))
    else this.store.remove(SESSION_KEY)
  }

  meta(): CloudSyncMeta {
    const raw = this.store.get(META_KEY)
    const empty: CloudSyncMeta = {
      profileUpdatedAt: null,
      characterUpdatedAt: null,
      settingsUpdatedAt: null,
      userId: null,
      lastSyncedAt: null,
      dirty: false,
    }
    if (!raw) return empty
    try {
      return { ...empty, ...(JSON.parse(raw) as Partial<CloudSyncMeta>) }
    } catch {
      return empty
    }
  }

  saveMeta(patch: Partial<CloudSyncMeta>): CloudSyncMeta {
    const next = { ...this.meta(), ...patch }
    this.store.set(META_KEY, JSON.stringify(next))
    return next
  }

  /** Carimba uma alteração local e marca que falta sincronizar. */
  touch(field: keyof SaveTimestamps): void {
    this.saveMeta({ [field]: this.now().toISOString(), dirty: true })
  }

  markDirty(): void {
    if (!this.meta().dirty) this.saveMeta({ dirty: true })
  }

  clearLocalCloudData(): void {
    this.store.remove(SESSION_KEY)
    this.store.remove(PKCE_KEY)
    this.store.remove(META_KEY)
  }

  // ---------- chamadas HTTP ----------

  private async request(path: string, init: RequestInit, accessToken?: string): Promise<Response> {
    const config = this.requireConfig()
    const headers = new Headers(init.headers)
    headers.set('apikey', config.anonKey)
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
    if (init.body) headers.set('Content-Type', 'application/json')
    let response: Response
    try {
      response = await this.fetchFn(`${config.url}${path}`, { ...init, headers })
    } catch {
      throw new CloudError('Sem conexão com o servidor. Seu progresso continua salvo neste aparelho.', null, true)
    }
    return response
  }

  private async errorFrom(response: Response, fallback: string): Promise<CloudError> {
    let detail = ''
    try {
      const body = (await response.json()) as Record<string, unknown>
      detail = String(body.error_description ?? body.msg ?? body.message ?? body.error ?? '')
    } catch {
      /* corpo vazio ou não-JSON */
    }
    return new CloudError(detail ? `${fallback} (${detail})` : fallback, response.status)
  }

  private sessionFrom(body: Record<string, unknown>): CloudSession {
    const user = userFrom(body.user)
    if (typeof body.access_token !== 'string' || typeof body.refresh_token !== 'string' || !user) {
      throw new CloudError('O servidor não devolveu uma sessão válida. Tente entrar de novo.')
    }
    const expiresAt = typeof body.expires_at === 'number'
      ? body.expires_at
      : Math.floor(this.now().getTime() / 1000) + (typeof body.expires_in === 'number' ? body.expires_in : 3600)
    return { accessToken: body.access_token, refreshToken: body.refresh_token, expiresAt, user }
  }

  // ---------- login com Google (OAuth + PKCE) ----------

  /**
   * Monta o endereço de autorização do Supabase e guarda o verificador PKCE
   * neste aparelho. Quem abre o endereço é a tela (navegador na web,
   * navegador do sistema no Android).
   */
  async startGoogleSignIn(redirectTo: string): Promise<string> {
    const config = this.requireConfig()
    const verifier = randomVerifier()
    const challenge = await pkceChallenge(verifier, this.digest)
    this.store.set(PKCE_KEY, JSON.stringify({ verifier, redirectTo, createdAt: this.now().toISOString() }))
    const params = new URLSearchParams({
      provider: 'google',
      redirect_to: redirectTo,
      code_challenge: challenge,
      code_challenge_method: 's256',
      prompt: 'select_account',
    })
    return `${config.url}/auth/v1/authorize?${params.toString()}`
  }

  /** Troca o código do retorno por uma sessão e a guarda neste aparelho. */
  async exchangeCode(code: string): Promise<CloudSession> {
    this.requireConfig()
    const raw = this.store.get(PKCE_KEY)
    let verifier = ''
    if (raw) {
      try {
        const pkce = JSON.parse(raw) as { verifier?: string; createdAt?: string }
        const age = this.now().getTime() - new Date(pkce.createdAt ?? 0).getTime()
        if (pkce.verifier && age >= 0 && age <= PKCE_MAX_AGE_MS) verifier = pkce.verifier
      } catch {
        /* verificador ilegível: tratado abaixo */
      }
    }
    if (!verifier) {
      throw new CloudError('O retorno do login expirou ou começou em outro aparelho. Toque em "Entrar com Google" de novo.')
    }
    const response = await this.request('/auth/v1/token?grant_type=pkce', {
      method: 'POST',
      body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
    })
    if (!response.ok) throw await this.errorFrom(response, 'Não foi possível concluir a entrada com Google.')
    const session = this.sessionFrom((await response.json()) as Record<string, unknown>)
    this.store.remove(PKCE_KEY)
    this.saveSession(session)
    this.saveMeta({ userId: session.user.id })
    return session
  }

  /** Renova a sessão com o refresh token (rotação: guarda o novo par). */
  async refreshSession(): Promise<CloudSession> {
    const current = this.session()
    if (!current) throw new CloudError('Você não está conectado com Google neste aparelho.')
    const response = await this.request('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: current.refreshToken }),
    })
    if (!response.ok) {
      if (response.status === 400 || response.status === 401) this.saveSession(null)
      throw await this.errorFrom(response, 'Sua sessão expirou. Entre com Google de novo.')
    }
    const session = this.sessionFrom((await response.json()) as Record<string, unknown>)
    this.saveSession(session)
    return session
  }

  /** Sessão válida para chamar a API, renovando antes se estiver vencendo. */
  async freshSession(): Promise<CloudSession> {
    const current = this.session()
    if (!current) throw new CloudError('Você não está conectado com Google neste aparelho.')
    const secondsLeft = current.expiresAt - Math.floor(this.now().getTime() / 1000)
    return secondsLeft > 60 ? current : this.refreshSession()
  }

  /** Chamada autenticada; se o token for recusado, renova uma vez e repete. */
  private async authed(path: string, init: RequestInit, fallback: string): Promise<Response> {
    let session = await this.freshSession()
    let response = await this.request(path, init, session.accessToken)
    if (response.status === 401) {
      session = await this.refreshSession()
      response = await this.request(path, init, session.accessToken)
    }
    if (!response.ok) throw await this.errorFrom(response, fallback)
    return response
  }

  /** Sai da conta neste aparelho. O jogo local continua como convidado. */
  async signOut(): Promise<void> {
    const current = this.session()
    try {
      if (current && this.config) {
        await this.request('/auth/v1/logout?scope=local', { method: 'POST' }, current.accessToken)
      }
    } catch {
      /* sair localmente vale mesmo sem rede */
    } finally {
      this.saveSession(null)
      this.store.remove(PKCE_KEY)
      this.saveMeta({ userId: null, dirty: false })
    }
  }

  // ---------- save na nuvem ----------

  /** Save da nuvem do jogador, ou null se ainda não houver nenhum. */
  async pullSave(): Promise<CloudSave | null> {
    const session = await this.freshSession()
    const path = `/rest/v1/player_saves?select=save,schema_version,updated_at&user_id=eq.${encodeURIComponent(session.user.id)}&limit=1`
    const response = await this.authed(path, { method: 'GET', headers: { Accept: 'application/json' } }, 'Não foi possível buscar seu progresso na nuvem.')
    const rows = (await response.json()) as { save?: unknown }[]
    if (!Array.isArray(rows) || rows.length === 0) return null
    return parseCloudSave(rows[0]?.save)
  }

  /** Grava (cria ou atualiza) o save do jogador na nuvem. */
  async pushSave(save: CloudSave): Promise<void> {
    const session = await this.freshSession()
    await this.authed(
      '/rest/v1/player_saves?on_conflict=user_id',
      {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ user_id: session.user.id, schema_version: save.version, save }),
      },
      'Não foi possível salvar seu progresso na nuvem.',
    )
    this.saveMeta({ userId: session.user.id, lastSyncedAt: this.now().toISOString(), dirty: false })
  }

  /**
   * Apaga a conta e o save no servidor (função delete_own_account, que só
   * apaga a própria conta). A limpeza local é feita por quem chama.
   */
  async deleteAccount(): Promise<void> {
    await this.authed(
      '/rest/v1/rpc/delete_own_account',
      { method: 'POST', body: JSON.stringify({}) },
      'Não foi possível apagar sua conta agora.',
    )
    this.clearLocalCloudData()
  }
}
