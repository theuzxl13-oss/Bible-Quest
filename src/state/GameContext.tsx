import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AgeRange, CharacterAppearance, Profile, Progress, Question, Settings } from '../types'
import { equipItem } from '../services/game/items'
import { identidadeFixa } from '../services/game/aparencia'
import { sanitizeNickname } from '../services/auth'
import { createLocalServices, type Services } from '../services'
import { DEFAULT_SETTINGS, emptyProgress } from '../services/storage/repositories'
import { applyMatch, type MatchInput, type MatchOutcome } from '../services/game/engine'
import type { DailyContext } from '../services/game/daily'
import type { CustomContent } from '../services/content'
import { QUESTIONS } from '../data/questions'
import { getExperience } from '../data/story'
import { openChest } from '../services/game/journeyMap'
import { unlockForExperience } from '../services/game/library'
import { buildCloudSave, mergeCloudSaves, type CloudSave } from '../services/cloud/save'
import { ANDROID_AUTH_REDIRECT, CloudError, parseAuthCallback, webRedirectUrl, type CloudUser } from '../services/cloud/supabase'
import { ANDROID } from '../plataforma'

/** Estado da conta Google opcional, para as telas Entrar e Perfil. */
export interface CloudState {
  /** As variáveis do Supabase existem neste build? */
  configured: boolean
  user: CloudUser | null
  status: 'desligado' | 'convidado' | 'sincronizando' | 'sincronizado' | 'pendente' | 'erro'
  lastSyncedAt: string | null
  error: string | null
}

interface GameContextValue {
  profile: Profile | null
  progress: Progress
  settings: Settings
  cloud: CloudState
  lastOutcome: MatchOutcome | null
  /** Banco de perguntas do Modo Livre (oficial + local, se habilitado no painel). */
  questionPool: Question[]
  customContent: CustomContent
  saveCustomContent(content: CustomContent): void
  dailyContext(): DailyContext
  /** Registra a última fase aberta e desbloqueia na Biblioteca seus personagens e lugares. */
  markVisited(experienceId: string): { newCharacters: string[]; newPlaces: string[] }
  /** Posição do avatar no mapa (para animar o avanço). */
  setMapCursor(experienceId: string): void
  /** Abre um baú (uma única vez). Retorna o XP ganho e itens desbloqueados. */
  claimChest(chestId: string): { xp: number; newItems: string[] }
  markWorldSeen(worldId: string): void
  createProfile(input: { nickname: string; avatar: string; ageRange: AgeRange }): Profile
  updateProfile(profile: Profile): void
  /** Salva a aparência do personagem sem alterar o progresso (guarda a anterior). */
  saveCharacter(appearance: CharacterAppearance): void
  /** Equipa um item na aparência salva (ex.: na tela de recompensa). */
  equipNow(itemId: string): void
  /** Marca itens desbloqueados como já apresentados. */
  acknowledgeItems(ids: string[]): void
  recordMatch(input: MatchInput): MatchOutcome
  updateSettings(patch: Partial<Settings>): void
  deleteAllData(): void
  exportData(): string
  /** Começa a entrada com Google (abre o navegador). */
  signInWithGoogle(): Promise<void>
  /** Conclui a entrada a partir do retorno (web ou deep link do Android). */
  handleAuthCallback(url: string): Promise<Profile | null>
  /** Sincroniza agora: busca a nuvem, mescla sem perder nada e envia. */
  syncNow(): Promise<void>
  /** Sai da conta Google neste aparelho; o jogo local continua. */
  signOutCloud(): Promise<void>
  /** Apaga a conta e o save na nuvem e os dados deste aparelho. */
  deleteCloudAccount(): Promise<void>
}

const GameContext = createContext<GameContextValue | null>(null)

/** Retorno do login guardado pela integração Android quando o app abre pelo deep link. */
export const PENDING_AUTH_CALLBACK_KEY = 'bq:auth-callback-pendente'
export const AUTH_CALLBACK_EVENT = 'bq:auth-callback'

export function GameProvider({ children, services: injected }: { children: ReactNode; services?: Services }) {
  const services = useMemo(() => injected ?? createLocalServices(), [injected])
  const [profile, setProfile] = useState<Profile | null>(() => services.auth.current())
  const [progress, setProgress] = useState<Progress>(() => services.progress.load())
  const [settings, setSettings] = useState<Settings>(() => services.settings.load())
  const [lastOutcome, setLastOutcome] = useState<MatchOutcome | null>(null)
  const [customContent, setCustomContent] = useState<CustomContent>(() => services.content.load())
  const [cloud, setCloud] = useState<CloudState>(() => {
    const user = services.cloud.session()?.user ?? null
    return {
      configured: services.cloud.configured,
      user,
      status: !services.cloud.configured ? 'desligado' : user ? 'pendente' : 'convidado',
      lastSyncedAt: services.cloud.meta().lastSyncedAt,
      error: null,
    }
  })

  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const syncChain = useRef<Promise<void>>(Promise.resolve())
  const started = useRef(false)

  const questionPool = useMemo(
    () => (customContent.includeInFreeMode ? [...QUESTIONS, ...customContent.questions] : QUESTIONS),
    [customContent],
  )

  // ---------- conta Google / sincronização ----------

  const localSave = useCallback(
    (): CloudSave =>
      buildCloudSave(
        { profile: services.auth.current(), progress: services.progress.load(), settings: services.settings.load() },
        services.cloud.meta(),
      ),
    [services],
  )

  const applySave = useCallback(
    (save: CloudSave) => {
      if (save.profile) setProfile(services.auth.update(save.profile))
      services.progress.save(save.progress)
      setProgress(save.progress)
      services.settings.save(save.settings)
      setSettings(save.settings)
      services.cloud.saveMeta({
        profileUpdatedAt: save.profileUpdatedAt,
        characterUpdatedAt: save.characterUpdatedAt,
        settingsUpdatedAt: save.settingsUpdatedAt,
      })
    },
    [services],
  )

  const noteSyncError = useCallback(
    (err: unknown) => {
      const message = err instanceof Error ? err.message : 'Não foi possível sincronizar agora.'
      services.cloud.markDirty()
      setCloud((prev) => ({
        ...prev,
        user: services.cloud.session()?.user ?? null,
        status: services.cloud.session() ? 'pendente' : prev.configured ? 'convidado' : 'desligado',
        error: message,
      }))
    },
    [services],
  )

  /** Busca a nuvem, mescla com o local sem regredir nada e envia o resultado. */
  const pullMergePush = useCallback(async () => {
    if (!services.cloud.session()) return
    setCloud((prev) => ({ ...prev, status: 'sincronizando', error: null }))
    try {
      const nuvem = await services.cloud.pullSave()
      const merged = mergeCloudSaves(localSave(), nuvem)
      applySave(merged)
      await services.cloud.pushSave(merged)
      setCloud((prev) => ({
        ...prev,
        user: services.cloud.session()?.user ?? prev.user,
        status: 'sincronizado',
        lastSyncedAt: services.cloud.meta().lastSyncedAt,
        error: null,
      }))
    } catch (err) {
      noteSyncError(err)
    }
  }, [services, localSave, applySave, noteSyncError])

  /** Envia o save local (depois de uma alteração no jogo). */
  const pushOnly = useCallback(async () => {
    if (!services.cloud.session()) return
    try {
      await services.cloud.pushSave(localSave())
      setCloud((prev) => ({
        ...prev,
        status: 'sincronizado',
        lastSyncedAt: services.cloud.meta().lastSyncedAt,
        error: null,
      }))
    } catch (err) {
      noteSyncError(err)
    }
  }, [services, localSave, noteSyncError])

  const enqueueSync = useCallback((task: () => Promise<void>) => {
    syncChain.current = syncChain.current.then(task, task)
    return syncChain.current
  }, [])

  /** Agenda o envio com uma pequena espera, juntando alterações seguidas. */
  const scheduleSync = useCallback(() => {
    if (!services.cloud.session()) return
    services.cloud.markDirty()
    setCloud((prev) => (prev.status === 'sincronizando' ? prev : { ...prev, status: 'pendente' }))
    if (syncTimer.current) clearTimeout(syncTimer.current)
    syncTimer.current = setTimeout(() => {
      syncTimer.current = null
      void enqueueSync(pushOnly)
    }, 1500)
  }, [services, enqueueSync, pushOnly])

  const syncNow = useCallback(async () => {
    if (syncTimer.current) {
      clearTimeout(syncTimer.current)
      syncTimer.current = null
    }
    await enqueueSync(pullMergePush)
  }, [enqueueSync, pullMergePush])

  const signInWithGoogle = useCallback(async () => {
    if (!services.cloud.configured) {
      throw new CloudError('O login com Google ainda não foi configurado nesta versão. Você pode jogar como convidado.')
    }
    const redirectTo = ANDROID ? ANDROID_AUTH_REDIRECT : webRedirectUrl(window.location)
    const url = await services.cloud.startGoogleSignIn(redirectTo)
    if (services.openAuthUrl) {
      await services.openAuthUrl(url)
    } else if (__ANDROID__) {
      // navegador do sistema: a senha do Google nunca é digitada dentro do jogo
      const { Browser } = await import('@capacitor/browser')
      await Browser.open({ url })
    } else {
      window.location.assign(url)
    }
  }, [services])

  const handleAuthCallback = useCallback(
    async (rawUrl: string): Promise<Profile | null> => {
      const { code, error } = parseAuthCallback(rawUrl)
      if (error) throw new CloudError(`A entrada com Google não foi concluída: ${error}`)
      if (!code) throw new CloudError('O retorno do login veio sem código. Toque em "Entrar com Google" de novo.')
      const session = await services.cloud.exchangeCode(code)
      setCloud((prev) => ({ ...prev, user: session.user, status: 'sincronizando', error: null }))
      await enqueueSync(pullMergePush)
      return services.auth.current()
    },
    [services, enqueueSync, pullMergePush],
  )

  const signOutCloud = useCallback(async () => {
    if (syncTimer.current) {
      clearTimeout(syncTimer.current)
      syncTimer.current = null
    }
    await services.cloud.signOut()
    setCloud((prev) => ({
      ...prev,
      user: null,
      status: prev.configured ? 'convidado' : 'desligado',
      error: null,
    }))
  }, [services])

  const deleteCloudAccount = useCallback(async () => {
    if (syncTimer.current) {
      clearTimeout(syncTimer.current)
      syncTimer.current = null
    }
    // primeiro o servidor: se falhar, nada local é apagado
    await services.cloud.deleteAccount()
    services.auth.signOut()
    services.progress.clear()
    services.settings.clear()
    setProfile(null)
    setProgress(emptyProgress())
    setSettings({ ...DEFAULT_SETTINGS })
    setLastOutcome(null)
    setCloud((prev) => ({
      ...prev,
      user: null,
      status: prev.configured ? 'convidado' : 'desligado',
      lastSyncedAt: null,
      error: null,
    }))
  }, [services])

  // Ao abrir: conclui um retorno de login pendente (Android) ou sincroniza a
  // sessão guardada. Sem conta, nada acontece e o jogo segue como convidado.
  useEffect(() => {
    const onCallback = (event: Event) => {
      const url = (event as CustomEvent<string>).detail
      if (typeof url === 'string') void handleAuthCallback(url).catch(noteSyncError)
    }
    const onOnline = () => {
      if (services.cloud.session() && services.cloud.meta().dirty) void enqueueSync(pullMergePush)
    }
    window.addEventListener(AUTH_CALLBACK_EVENT, onCallback)
    window.addEventListener('online', onOnline)
    if (!started.current) {
      started.current = true
      let pending: string | null = null
      try {
        pending = window.sessionStorage.getItem(PENDING_AUTH_CALLBACK_KEY)
        if (pending) window.sessionStorage.removeItem(PENDING_AUTH_CALLBACK_KEY)
      } catch {
        pending = null
      }
      if (pending) void handleAuthCallback(pending).catch(noteSyncError)
      else if (services.cloud.session()) void enqueueSync(pullMergePush)
    }
    return () => {
      window.removeEventListener(AUTH_CALLBACK_EVENT, onCallback)
      window.removeEventListener('online', onOnline)
    }
  }, [services, handleAuthCallback, enqueueSync, pullMergePush, noteSyncError])

  useEffect(
    () => () => {
      if (syncTimer.current) clearTimeout(syncTimer.current)
    },
    [],
  )

  // ---------- jogo local (como sempre foi) ----------

  const saveCustomContent = useCallback(
    (c: CustomContent) => {
      services.content.save(c)
      setCustomContent(c)
    },
    [services],
  )

  const dailyContext = useCallback(() => services.daily.context(services.progress.load()), [services])

  const markVisited = useCallback(
    (experienceId: string) => {
      const p = services.progress.load()
      const exp = getExperience(experienceId)
      const unlocked = exp ? unlockForExperience(p, exp) : { progress: p, newCharacters: [], newPlaces: [] }
      if (p.lastExperienceId === experienceId && unlocked.progress === p) return { newCharacters: [], newPlaces: [] }
      const next = { ...unlocked.progress, lastExperienceId: experienceId }
      services.progress.save(next)
      setProgress(next)
      scheduleSync()
      return { newCharacters: unlocked.newCharacters, newPlaces: unlocked.newPlaces }
    },
    [services, scheduleSync],
  )

  const setMapCursor = useCallback(
    (experienceId: string) => {
      const p = services.progress.load()
      if (p.mapCursor === experienceId) return
      const next = { ...p, mapCursor: experienceId }
      services.progress.save(next)
      setProgress(next)
      scheduleSync()
    },
    [services, scheduleSync],
  )

  const claimChest = useCallback(
    (chestId: string) => {
      const { progress: next, xp, newItems } = openChest(services.progress.load(), chestId)
      if (xp > 0) {
        services.progress.save(next)
        setProgress(next)
        scheduleSync()
      }
      return { xp, newItems }
    },
    [services, scheduleSync],
  )

  const markWorldSeen = useCallback(
    (worldId: string) => {
      const p = services.progress.load()
      if (p.worldsSeen.includes(worldId)) return
      const next = { ...p, worldsSeen: [...p.worldsSeen, worldId] }
      services.progress.save(next)
      setProgress(next)
      scheduleSync()
    },
    [services, scheduleSync],
  )

  useEffect(() => {
    const root = document.documentElement
    root.dataset.font = settings.fontScale
    root.dataset.contrast = settings.highContrast ? 'alto' : 'normal'
    root.dataset.motion = settings.reduceMotion ? 'reduzido' : 'normal'
  }, [settings])

  const createProfile = useCallback(
    (input: { nickname: string; avatar: string; ageRange: AgeRange }) => {
      const p = services.auth.createLocalProfile(input)
      services.cloud.touch('profileUpdatedAt')
      setProfile(p)
      scheduleSync()
      return p
    },
    [services, scheduleSync],
  )

  const updateProfile = useCallback(
    (p: Profile) => {
      const before = services.auth.current()
      const saved = services.auth.update(p)
      if (JSON.stringify(before?.character ?? null) !== JSON.stringify(saved.character ?? null)) {
        services.cloud.touch('characterUpdatedAt')
      } else {
        services.cloud.touch('profileUpdatedAt')
      }
      setProfile(saved)
      scheduleSync()
    },
    [services, scheduleSync],
  )

  const saveCharacter = useCallback(
    (appearance: CharacterAppearance) => {
      const current = services.auth.current()
      if (!current) return
      const name = sanitizeNickname(appearance.name) || current.nickname
      const next = { ...identidadeFixa(appearance), name } // identidade fixa: só os dois personagens
      const changed = JSON.stringify(current.character) !== JSON.stringify(next)
      setProfile(services.auth.update({ ...current, character: next, previousCharacter: changed && current.character ? current.character : current.previousCharacter }))
      if (changed) services.cloud.touch('characterUpdatedAt')
      scheduleSync()
    },
    [services, scheduleSync],
  )

  const equipNow = useCallback(
    (itemId: string) => {
      const current = services.auth.current()
      if (!current?.character) return
      saveCharacter(equipItem(current.character, itemId))
    },
    [services, saveCharacter],
  )

  const acknowledgeItems = useCallback(
    (ids: string[]) => {
      const p = services.progress.load()
      const unseen = p.items.unseen.filter((id) => !ids.includes(id))
      if (unseen.length === p.items.unseen.length) return
      const next = { ...p, items: { ...p.items, unseen } }
      services.progress.save(next)
      setProgress(next)
      scheduleSync()
    },
    [services, scheduleSync],
  )

  const recordMatch = useCallback(
    (input: MatchInput) => {
      const current = services.progress.load()
      const outcome = applyMatch(current, input, services.daily.context(current).day)
      services.progress.save(outcome.progress)
      setProgress(outcome.progress)
      setLastOutcome(outcome)
      scheduleSync()
      return outcome
    },
    [services, scheduleSync],
  )

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch }
        services.settings.save(next)
        return next
      })
      services.cloud.touch('settingsUpdatedAt')
      scheduleSync()
    },
    [services, scheduleSync],
  )

  const deleteAllData = useCallback(() => {
    // apaga só este aparelho e sai da conta aqui, para a cópia da nuvem não
    // voltar sozinha na próxima sincronização; apagar a conta é outro botão
    void services.cloud.signOut()
    setCloud((prev) => ({ ...prev, user: null, status: prev.configured ? 'convidado' : 'desligado', error: null }))
    services.auth.signOut()
    services.progress.clear()
    setProfile(null)
    setProgress(emptyProgress())
    setLastOutcome(null)
  }, [services])

  const exportData = useCallback(
    () =>
      JSON.stringify(
        {
          app: 'Bible Quest',
          exportedAt: new Date().toISOString(),
          profile,
          progress,
          settings,
          contaGoogle: cloud.user
            ? { email: cloud.user.email, nome: cloud.user.name, ultimaSincronizacao: cloud.lastSyncedAt }
            : null,
        },
        null,
        2,
      ),
    [profile, progress, settings, cloud.user, cloud.lastSyncedAt],
  )

  const value: GameContextValue = {
    profile,
    progress,
    settings,
    cloud,
    lastOutcome,
    questionPool,
    customContent,
    saveCustomContent,
    dailyContext,
    markVisited,
    setMapCursor,
    claimChest,
    markWorldSeen,
    createProfile,
    updateProfile,
    saveCharacter,
    equipNow,
    acknowledgeItems,
    recordMatch,
    updateSettings,
    deleteAllData,
    exportData,
    signInWithGoogle,
    handleAuthCallback,
    syncNow,
    signOutCloud,
    deleteCloudAccount,
  }
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame precisa estar dentro de <GameProvider>')
  return ctx
}
