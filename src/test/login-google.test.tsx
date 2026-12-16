import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import App from '../App'
import { GameProvider } from '../state/GameContext'
import { createLocalServices, type Services } from '../services'
import { MemoryStore } from '../services/storage/keyValueStore'
import { DEFAULT_SETTINGS, emptyProgress, STORAGE_PREFIX } from '../services/storage/repositories'
import { buildCloudSave, mergeCloudSaves, mergeProgress, parseCloudSave, type CloudSave } from '../services/cloud/save'
import { parseAuthCallback, SupabaseCloudClient, webRedirectUrl } from '../services/cloud/supabase'
import { readSupabaseConfig } from '../services/supabase/config'
import type { CharacterAppearance, Profile, Progress } from '../types'

/*
 * Login com Google (Supabase, OAuth + PKCE) com mocks — nenhuma conta real.
 * Cobre: mesclagem sem perder progresso, troca de código/sessão/refresh,
 * push/pull, apagar conta, convidado sem configuração e as telas.
 */

const CONFIG = { url: 'https://projeto-teste.supabase.co', anonKey: 'chave-publica-teste' }
const USER = { id: 'user-1', email: 'jogador@example.com', user_metadata: { full_name: 'Jogador Teste', avatar_url: 'https://example.com/foto.png' } }

function personagem(name: string): CharacterAppearance {
  return {
    version: 2, id: name, name, base: 'feminino', body: 'feminino', skin: 1, face: 'suave',
    hairStyle: 'tranca', hairColor: 0,
    equipped: { tunica: 'tunica-linho', manto: null, calcado: 'sandalias-simples', cinto: 'cinto-corda', acessorios: [] },
  }
}

function perfil(patch: Partial<Profile> = {}): Profile {
  return {
    id: 'perfil-local', nickname: 'Lia', avatar: 'lamp', ageRange: '18mais',
    createdAt: '2026-01-01T00:00:00.000Z', storage: 'local', character: personagem('Lia'), ...patch,
  }
}

function progresso(patch: Partial<Progress> = {}): Progress {
  return { ...emptyProgress(), ...patch }
}

function save(patch: Partial<CloudSave> = {}): CloudSave {
  return {
    ...buildCloudSave(
      { profile: perfil(), progress: progresso(), settings: { ...DEFAULT_SETTINGS } },
      { profileUpdatedAt: '2026-01-02T00:00:00.000Z', characterUpdatedAt: '2026-01-02T00:00:00.000Z', settingsUpdatedAt: '2026-01-02T00:00:00.000Z' },
      new Date('2026-01-02T00:00:00.000Z'),
    ),
    ...patch,
  }
}

describe('mesclagem do save (local × nuvem)', () => {
  it('união e máximos: XP, fases, conquistas, itens, baús, biblioteca, histórico, quiz, livre e estatísticas', () => {
    const a = progresso({
      xp: 300,
      experiences: { 'gn-criacao': { completed: true, bestStars: 3, bestScore: 90, attempts: 2 } },
      achievements: { primeira: '2026-01-01T00:00:00.000Z' },
      history: [{ id: 'm1', date: '2026-01-01T10:00:00.000Z', mode: 'historia', title: 'Criação', correct: 5, total: 5, score: 50, xp: 50, stars: 3, passed: true }],
      chests: { bau1: '2026-01-01T00:00:00.000Z' },
      library: { characters: { adao: '2026-01-01T00:00:00.000Z' }, places: {} },
      items: { unlocked: { cajado: '2026-01-01T00:00:00.000Z' }, unseen: ['cajado'] },
      quiz: { nodes: { q1: { completed: true, bestStars: 2, bestScore: 40, attempts: 1 } } },
      free: { matches: 4, byMode: { aleatorias: { played: 4, best: 80 } }, oneClueHits: 1, bestTimeAttack: 7 },
      stats: { answered: 40, correct: 30, perfectExperiences: 1, byType: { multiple: { answered: 40, correct: 30 } } },
      streak: { current: 3, best: 5, lastDay: '2026-01-03' },
      daily: { lastCompletedDay: '2026-01-03', completedCount: 3, log: [{ day: '2026-01-03', correct: 5, total: 5, xp: 60 }] },
    })
    const b = progresso({
      xp: 500,
      experiences: {
        'gn-criacao': { completed: false, bestStars: 1, bestScore: 95, attempts: 1 },
        'gn-eden': { completed: true, bestStars: 2, bestScore: 70, attempts: 1 },
      },
      achievements: { segunda: '2026-01-02T00:00:00.000Z' },
      history: [
        { id: 'm1', date: '2026-01-01T10:00:00.000Z', mode: 'historia', title: 'Criação', correct: 5, total: 5, score: 50, xp: 50, stars: 3, passed: true },
        { id: 'm2', date: '2026-01-02T10:00:00.000Z', mode: 'livre', title: 'Treino', correct: 3, total: 5, score: 30, xp: 10, stars: 0, passed: false },
      ],
      chests: { bau2: '2026-01-02T00:00:00.000Z' },
      library: { characters: {}, places: { eden: '2026-01-02T00:00:00.000Z' } },
      items: { unlocked: { manto: '2026-01-02T00:00:00.000Z' }, unseen: ['manto'] },
      quiz: { nodes: { q2: { completed: true, bestStars: 3, bestScore: 60, attempts: 2 } } },
      free: { matches: 2, byMode: { aleatorias: { played: 2, best: 99 } }, oneClueHits: 3, bestTimeAttack: 5 },
      stats: { answered: 25, correct: 20, perfectExperiences: 2, byType: { truefalse: { answered: 25, correct: 20 } } },
      streak: { current: 1, best: 9, lastDay: '2026-01-02' },
      daily: { lastCompletedDay: '2026-01-02', completedCount: 2, log: [{ day: '2026-01-02', correct: 4, total: 5, xp: 40 }] },
    })
    const m = mergeProgress(a, b)
    expect(m.xp).toBe(500)
    expect(m.experiences['gn-criacao']).toEqual({ completed: true, bestStars: 3, bestScore: 95, attempts: 2 })
    expect(m.experiences['gn-eden'].completed).toBe(true)
    expect(Object.keys(m.achievements).sort()).toEqual(['primeira', 'segunda'])
    expect(m.history.map((h) => h.id)).toEqual(['m2', 'm1'])
    expect(Object.keys(m.chests).sort()).toEqual(['bau1', 'bau2'])
    expect(m.library.characters).toHaveProperty('adao')
    expect(m.library.places).toHaveProperty('eden')
    expect(Object.keys(m.items.unlocked).sort()).toEqual(['cajado', 'manto'])
    expect(m.quiz.nodes.q1.completed && m.quiz.nodes.q2.completed).toBe(true)
    expect(m.free).toMatchObject({ matches: 4, oneClueHits: 3, bestTimeAttack: 7 })
    expect(m.free.byMode.aleatorias).toEqual({ played: 4, best: 99 })
    expect(m.stats).toMatchObject({ answered: 40, correct: 30, perfectExperiences: 2 })
    expect(m.streak).toEqual({ current: 3, best: 9, lastDay: '2026-01-03' })
    expect(m.daily.completedCount).toBe(3)
    expect(m.daily.log.map((e) => e.day)).toEqual(['2026-01-03', '2026-01-02'])
    // simétrica: mesclar ao contrário não perde nada
    expect(mergeProgress(b, a).xp).toBe(500)
    expect(Object.keys(mergeProgress(b, a).experiences).sort()).toEqual(['gn-criacao', 'gn-eden'])
  })

  it('nuvem vazia recebe o local; sem perfil local, adota o da nuvem', () => {
    const local = save({ progress: progresso({ xp: 120 }) })
    expect(mergeCloudSaves(local, null).progress.xp).toBe(120)
    const semLocal = save({ profile: null, progress: progresso({ xp: 10 }) })
    const nuvem = save({ profile: perfil({ nickname: 'Nuvem' }), progress: progresso({ xp: 80 }) })
    const m = mergeCloudSaves(semLocal, nuvem)
    expect(m.profile?.nickname).toBe('Nuvem')
    expect(m.progress.xp).toBe(80)
  })

  it('conflito de personagem: vence o mais recente e o outro fica em previousCharacter', () => {
    const local = save({
      profile: perfil({ character: personagem('Local') }),
      characterUpdatedAt: '2026-02-01T00:00:00.000Z',
    })
    const nuvem = save({
      profile: perfil({ character: personagem('Nuvem') }),
      characterUpdatedAt: '2026-03-01T00:00:00.000Z',
    })
    const m = mergeCloudSaves(local, nuvem)
    expect(m.profile?.character?.name).toBe('Nuvem')
    expect(m.profile?.previousCharacter?.name).toBe('Local')
    const invertido = mergeCloudSaves(nuvem, local)
    expect(invertido.profile?.character?.name).toBe('Nuvem')
    expect(invertido.profile?.previousCharacter?.name).toBe('Local')
  })

  it('faixa etária fica na mais restritiva e preferências usam a mais recente', () => {
    const local = save({
      profile: perfil({ ageRange: 'ate12' }),
      settings: { ...DEFAULT_SETTINGS, fontScale: 'extra' },
      settingsUpdatedAt: '2026-03-01T00:00:00.000Z',
    })
    const nuvem = save({
      profile: perfil({ ageRange: '18mais' }),
      settings: { ...DEFAULT_SETTINGS, fontScale: 'normal', onboardingDone: true },
      settingsUpdatedAt: '2026-01-01T00:00:00.000Z',
    })
    const m = mergeCloudSaves(local, nuvem)
    expect(m.profile?.ageRange).toBe('ate12')
    expect(m.settings.fontScale).toBe('extra')
    expect(m.settings.onboardingDone).toBe(true)
  })

  it('save da nuvem fora do formato é ignorado (não apaga o local)', () => {
    expect(parseCloudSave(null)).toBeNull()
    expect(parseCloudSave({ version: 99 })).toBeNull()
    expect(parseCloudSave({ version: 1, progress: 'x' })).toBeNull()
    expect(parseCloudSave(save())?.profile?.nickname).toBe('Lia')
  })
})

type Call = { url: string; init: RequestInit }
function fakeFetch(handler: (url: string, init: RequestInit) => Response | Promise<Response>) {
  const calls: Call[] = []
  const fetchFn = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input)
    calls.push({ url, init })
    return handler(url, init)
  })
  return { calls, fetchFn: fetchFn as unknown as typeof fetch }
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const tokenBody = (access = 'access-1', refresh = 'refresh-1') => ({
  access_token: access, refresh_token: refresh, expires_in: 3600, user: USER,
})

describe('cliente Supabase (fetch, PKCE)', () => {
  it('sem variáveis ou com URL inválida, fica desligado', () => {
    expect(readSupabaseConfig({})).toBeNull()
    expect(readSupabaseConfig({ VITE_SUPABASE_URL: 'não é url', VITE_SUPABASE_ANON_KEY: 'x' })).toBeNull()
    expect(readSupabaseConfig({ VITE_SUPABASE_URL: 'http://exemplo.com', VITE_SUPABASE_ANON_KEY: 'x' })).toBeNull()
    expect(readSupabaseConfig({ VITE_SUPABASE_URL: 'https://a.supabase.co/', VITE_SUPABASE_ANON_KEY: ' x ' }))
      .toEqual({ url: 'https://a.supabase.co', anonKey: 'x' })
    expect(new SupabaseCloudClient(new MemoryStore(), null).configured).toBe(false)
  })

  it('endereços de retorno: web em subpasta, prévia e deep link do Android', () => {
    expect(webRedirectUrl({ origin: 'https://bible-quest-8ja.pages.dev', pathname: '/' }))
      .toBe('https://bible-quest-8ja.pages.dev/auth/callback/')
    expect(webRedirectUrl({ origin: 'https://theuzxl13-oss.github.io', pathname: '/Bible-Quest/previa/' }))
      .toBe('https://theuzxl13-oss.github.io/Bible-Quest/previa/auth/callback/')
    expect(webRedirectUrl({ origin: 'https://theuzxl13-oss.github.io', pathname: '/Bible-Quest/index.html' }))
      .toBe('https://theuzxl13-oss.github.io/Bible-Quest/auth/callback/')
    expect(parseAuthCallback('https://x/auth/callback/?code=abc')).toEqual({ code: 'abc', error: null })
    expect(parseAuthCallback('com.kzanntech.biblequest://auth-callback?code=xyz')).toEqual({ code: 'xyz', error: null })
    expect(parseAuthCallback('https://x/#/auth/callback?code=hash')).toEqual({ code: 'hash', error: null })
    expect(parseAuthCallback('https://x/auth/callback/?error=access_denied&error_description=Cancelado+pelo+usuário').error)
      .toContain('Cancelado')
  })

  it('começa o login com PKCE e troca o código por sessão guardada', async () => {
    const store = new MemoryStore()
    const { calls, fetchFn } = fakeFetch(() => json(tokenBody()))
    const client = new SupabaseCloudClient(store, CONFIG, { fetchFn, digest: async () => 'desafio-teste' })
    const url = new URL(await client.startGoogleSignIn('https://bible-quest-8ja.pages.dev/auth/callback/'))
    expect(url.origin + url.pathname).toBe('https://projeto-teste.supabase.co/auth/v1/authorize')
    expect(url.searchParams.get('provider')).toBe('google')
    expect(url.searchParams.get('redirect_to')).toBe('https://bible-quest-8ja.pages.dev/auth/callback/')
    expect(url.searchParams.get('code_challenge')).toBe('desafio-teste')
    expect(url.searchParams.get('code_challenge_method')).toBe('s256')

    const session = await client.exchangeCode('codigo-123')
    expect(session.user).toMatchObject({ id: 'user-1', email: 'jogador@example.com', name: 'Jogador Teste' })
    const troca = calls[0]
    expect(troca.url).toContain('/auth/v1/token?grant_type=pkce')
    const corpo = JSON.parse(String(troca.init.body))
    expect(corpo.auth_code).toBe('codigo-123')
    expect(corpo.code_verifier).toBeTruthy()
    expect(new Headers(troca.init.headers).get('apikey')).toBe('chave-publica-teste')
    // sessão persistida e verificador descartado
    expect(client.session()?.accessToken).toBe('access-1')
    await expect(client.exchangeCode('de-novo')).rejects.toThrow(/expirou|outro aparelho/)
  })

  it('renova a sessão vencendo (refresh com rotação) e desloga limpando o local', async () => {
    const store = new MemoryStore()
    const { calls, fetchFn } = fakeFetch((url) =>
      url.includes('grant_type=refresh_token') ? json(tokenBody('access-2', 'refresh-2')) : json({}),
    )
    const client = new SupabaseCloudClient(store, CONFIG, { fetchFn })
    store.set(`${STORAGE_PREFIX}cloud-session`, JSON.stringify({
      accessToken: 'access-1', refreshToken: 'refresh-1',
      expiresAt: Math.floor(Date.now() / 1000) - 10,
      user: { id: 'user-1', email: USER.email, name: 'Jogador Teste', avatarUrl: null },
    }))
    const fresh = await client.freshSession()
    expect(fresh.accessToken).toBe('access-2')
    expect(client.session()?.refreshToken).toBe('refresh-2')
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ refresh_token: 'refresh-1' })

    await client.signOut()
    expect(client.session()).toBeNull()
    expect(calls.some((c) => c.url.includes('/auth/v1/logout'))).toBe(true)
  })

  it('pull/push do save e apagar conta chamam PostgREST com o token do jogador', async () => {
    const store = new MemoryStore()
    const nuvem = save({ progress: progresso({ xp: 777 }) })
    const { calls, fetchFn } = fakeFetch((url, init) => {
      if (url.includes('/rest/v1/player_saves') && init.method === 'GET') return json([{ save: nuvem, schema_version: 1 }])
      return json({}, url.includes('rpc') ? 200 : 201)
    })
    const client = new SupabaseCloudClient(store, CONFIG, { fetchFn })
    store.set(`${STORAGE_PREFIX}cloud-session`, JSON.stringify({
      accessToken: 'access-1', refreshToken: 'refresh-1',
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
      user: { id: 'user-1', email: USER.email, name: 'Jogador Teste', avatarUrl: null },
    }))
    expect((await client.pullSave())?.progress.xp).toBe(777)
    const pull = calls[0]
    expect(pull.url).toContain('user_id=eq.user-1')
    expect(new Headers(pull.init.headers).get('Authorization')).toBe('Bearer access-1')

    await client.pushSave(save({ progress: progresso({ xp: 888 }) }))
    const push = calls[1]
    expect(push.url).toContain('/rest/v1/player_saves?on_conflict=user_id')
    expect(new Headers(push.init.headers).get('Prefer')).toContain('merge-duplicates')
    expect(JSON.parse(String(push.init.body))).toMatchObject({ user_id: 'user-1', schema_version: 1 })
    expect(client.meta().dirty).toBe(false)
    expect(client.meta().lastSyncedAt).toBeTruthy()

    await client.deleteAccount()
    expect(calls[2].url).toContain('/rest/v1/rpc/delete_own_account')
    expect(client.session()).toBeNull()
  })

  it('SQL do banco: RLS só do dono e função de apagar a própria conta', () => {
    const sql = readFileSync(join(process.cwd(), 'docs/supabase/login-google.sql'), 'utf8')
    expect(sql).toContain('create table if not exists public.player_saves')
    expect(sql).toContain('references auth.users (id) on delete cascade')
    expect(sql).toContain('enable row level security')
    expect(sql.match(/user_id = \(select auth\.uid\(\)\)/g)?.length).toBeGreaterThanOrEqual(4)
    expect(sql).toContain('create or replace function public.delete_own_account()')
    expect(sql).toContain('security definer')
    expect(sql).toContain('grant execute on function public.delete_own_account() to authenticated')
    expect(sql).toContain('revoke all on function public.delete_own_account() from public, anon')
    // páginas estáticas de retorno e exclusão existem e usam o suporte coerente
    const callback = readFileSync(join(process.cwd(), 'public/auth/callback/index.html'), 'utf8')
    expect(callback).toContain('#/auth/callback')
    const apagar = readFileSync(join(process.cwd(), 'public/apagar-conta/index.html'), 'utf8')
    expect(apagar).toContain('questbible01@gmail.com')
    expect(apagar).toContain('Apagar minha conta do Bible Quest')
  })
})

function servicesComNuvem(store: MemoryStore, fetchFn: typeof fetch, openAuthUrl?: Services['openAuthUrl']): Services {
  const services = createLocalServices(store)
  services.cloud = new SupabaseCloudClient(store, CONFIG, { fetchFn, digest: async () => 'desafio-teste' })
  if (openAuthUrl) services.openAuthUrl = openAuthUrl
  return services
}

function semearSessao(store: MemoryStore) {
  store.set(`${STORAGE_PREFIX}cloud-session`, JSON.stringify({
    accessToken: 'access-1', refreshToken: 'refresh-1',
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
    user: { id: 'user-1', email: USER.email, name: 'Jogador Teste', avatarUrl: null },
  }))
}

describe('telas Entrar e Perfil com a conta Google', () => {
  it('sem configuração: botão indisponível e convidado funciona como hoje', async () => {
    render(
      <MemoryRouter initialEntries={['/entrar']}>
        <GameProvider services={createLocalServices(new MemoryStore())}>
          <App />
        </GameProvider>
      </MemoryRouter>,
    )
    expect(await screen.findByRole('heading', { name: /crie seu perfil local/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /entrar com google/i })).toBeDisabled()
    expect(screen.getByText(/ainda não foi configurado nesta versão/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /continuar como convidado/i })).toBeInTheDocument()
  })

  it('com configuração: clicar em Entrar com Google abre a autorização do Supabase', async () => {
    const abrir = vi.fn(async (_url: string) => {})
    const { fetchFn } = fakeFetch(() => json({}))
    render(
      <MemoryRouter initialEntries={['/entrar']}>
        <GameProvider services={servicesComNuvem(new MemoryStore(), fetchFn, abrir)}>
          <App />
        </GameProvider>
      </MemoryRouter>,
    )
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /entrar com google/i }))
    await waitFor(() => expect(abrir).toHaveBeenCalledTimes(1))
    const url = new URL(abrir.mock.calls[0][0])
    expect(url.pathname).toBe('/auth/v1/authorize')
    expect(url.searchParams.get('provider')).toBe('google')
    expect(url.searchParams.get('redirect_to')).toMatch(/\/auth\/callback\/$/)
  })

  it('retorno do login troca o código, mescla a nuvem e mostra a conta no Perfil', async () => {
    const store = new MemoryStore()
    const local = createLocalServices(store)
    const p = local.auth.createLocalProfile({ nickname: 'Lia', avatar: 'lamp', ageRange: '18mais' })
    local.auth.update({ ...p, character: personagem('Lia') })
    local.progress.save(progresso({ xp: 100 }))
    const nuvem = save({ profile: perfil({ nickname: 'Lia' }), progress: progresso({ xp: 900 }) })
    const { calls, fetchFn } = fakeFetch((url, init) => {
      if (url.includes('grant_type=pkce')) return json(tokenBody())
      if (url.includes('/rest/v1/player_saves') && init.method === 'GET') return json([{ save: nuvem }])
      return json({}, 201)
    })
    // verificador PKCE guardado quando o login começou neste aparelho
    store.set(`${STORAGE_PREFIX}cloud-pkce`, JSON.stringify({
      verifier: 'verificador-teste', redirectTo: 'https://bible-quest-8ja.pages.dev/auth/callback/',
      createdAt: new Date().toISOString(),
    }))
    render(
      <MemoryRouter initialEntries={['/auth/callback?code=codigo-123']}>
        <GameProvider services={servicesComNuvem(store, fetchFn)}>
          <App />
        </GameProvider>
      </MemoryRouter>,
    )
    // trocou o código, buscou a nuvem, mesclou (XP maior vence) e enviou de volta
    await waitFor(() => expect(createLocalServices(store).progress.load().xp).toBe(900))
    expect(calls.some((c) => c.url.includes('grant_type=pkce'))).toBe(true)
    expect(calls.some((c) => c.init.method === 'GET' && c.url.includes('player_saves'))).toBe(true)
    expect(calls.some((c) => c.init.method === 'POST' && c.url.includes('player_saves'))).toBe(true)
  })

  it('perfil logado: mostra e-mail, sincroniza, sair mantém o jogo local', async () => {
    const store = new MemoryStore()
    const local = createLocalServices(store)
    const p = local.auth.createLocalProfile({ nickname: 'Lia', avatar: 'lamp', ageRange: '18mais' })
    local.auth.update({ ...p, character: personagem('Lia') })
    semearSessao(store)
    const { calls, fetchFn } = fakeFetch((url, init) => {
      if (url.includes('/rest/v1/player_saves') && init.method === 'GET') return json([])
      return json({}, 201)
    })
    render(
      <MemoryRouter initialEntries={['/perfil']}>
        <GameProvider services={servicesComNuvem(store, fetchFn)}>
          <App />
        </GameProvider>
      </MemoryRouter>,
    )
    expect(await screen.findByText('jogador@example.com')).toBeInTheDocument()
    expect(await screen.findByText(/progresso sincronizado/i)).toBeInTheDocument()
    // ao abrir, buscou a nuvem vazia e enviou o save local
    await waitFor(() => expect(calls.some((c) => c.init.method === 'POST' && c.url.includes('player_saves'))).toBe(true))

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /sair da conta/i }))
    expect(await screen.findByRole('button', { name: /entrar com google/i })).toBeInTheDocument()
    // o perfil local continua
    expect(screen.getByRole('heading', { name: 'Lia' })).toBeInTheDocument()
  })

  it('apagar conta exige digitar APAGAR, chama o servidor e limpa o aparelho', async () => {
    const store = new MemoryStore()
    const local = createLocalServices(store)
    const p = local.auth.createLocalProfile({ nickname: 'Lia', avatar: 'lamp', ageRange: '18mais' })
    local.auth.update({ ...p, character: personagem('Lia') })
    semearSessao(store)
    const { calls, fetchFn } = fakeFetch((url, init) => {
      if (url.includes('/rest/v1/player_saves') && init.method === 'GET') return json([])
      return json({}, 201)
    })
    render(
      <MemoryRouter initialEntries={['/perfil']}>
        <GameProvider services={servicesComNuvem(store, fetchFn)}>
          <App />
        </GameProvider>
      </MemoryRouter>,
    )
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /apagar minha conta e meus dados/i }))
    const confirmar = screen.getByRole('button', { name: /apagar conta definitivamente/i })
    expect(confirmar).toBeDisabled()
    await user.type(screen.getByLabelText(/digite apagar/i), 'APAGAR')
    expect(confirmar).toBeEnabled()
    await user.click(confirmar)
    await waitFor(() => expect(calls.some((c) => c.url.includes('/rpc/delete_own_account'))).toBe(true))
    await waitFor(() => expect(createLocalServices(store).auth.current()).toBeNull())
    expect(createLocalServices(store).progress.load().xp).toBe(0)
  })

  it('offline ao abrir: não quebra, avisa pendente e mantém o progresso local', async () => {
    const store = new MemoryStore()
    const local = createLocalServices(store)
    const p = local.auth.createLocalProfile({ nickname: 'Lia', avatar: 'lamp', ageRange: '18mais' })
    local.auth.update({ ...p, character: personagem('Lia') })
    local.progress.save(progresso({ xp: 321 }))
    semearSessao(store)
    const fetchFn = vi.fn(async () => {
      throw new Error('offline')
    }) as unknown as typeof fetch
    render(
      <MemoryRouter initialEntries={['/perfil']}>
        <GameProvider services={servicesComNuvem(store, fetchFn)}>
          <App />
        </GameProvider>
      </MemoryRouter>,
    )
    expect(await screen.findByText(/aguardando sincronizar/i)).toBeInTheDocument()
    expect(screen.getByText(/321 XP/)).toBeInTheDocument()
  })
})
