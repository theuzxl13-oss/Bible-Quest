import type { AgeRange, CharacterAppearance, ExperienceProgress, MatchRecord, Profile, Progress, Settings } from '../../types'
import { DEFAULT_SETTINGS, emptyProgress, migrateCharacter, migrateProgress } from '../storage/repositories'
import { sanitizeNickname } from '../auth'

/*
 * Envelope do save do jogador guardado na nuvem (tabela public.player_saves,
 * coluna `save` jsonb — ver docs/supabase/login-google.sql).
 *
 * O jogo continua sendo local primeiro: perfil, progresso e preferências vivem
 * nos repositórios locais e este envelope é só a cópia sincronizada. Ao entrar
 * com Google, o save da nuvem é MESCLADO com o local sem regredir nada:
 * união de conquistas/itens/baús/biblioteca/histórico e máximos de XP, fases,
 * estrelas, pontuações e estatísticas. Perfil/personagem/preferências usam o
 * carimbo de tempo mais recente; o personagem que perde o conflito fica
 * guardado em `previousCharacter` (nada some em silêncio).
 */
export const CLOUD_SAVE_VERSION = 1

export interface CloudSave {
  version: typeof CLOUD_SAVE_VERSION
  profile: Profile | null
  progress: Progress
  settings: Settings
  /** Última alteração do perfil (apelido/selo/faixa etária). */
  profileUpdatedAt: string | null
  /** Última alteração do personagem. */
  characterUpdatedAt: string | null
  /** Última alteração das preferências. */
  settingsUpdatedAt: string | null
  /** Quando este envelope foi montado para envio. */
  savedAt: string
}

export interface SaveTimestamps {
  profileUpdatedAt: string | null
  characterUpdatedAt: string | null
  settingsUpdatedAt: string | null
}

export function buildCloudSave(
  data: { profile: Profile | null; progress: Progress; settings: Settings },
  timestamps: SaveTimestamps,
  now: Date = new Date(),
): CloudSave {
  return {
    version: CLOUD_SAVE_VERSION,
    profile: data.profile,
    progress: data.progress,
    settings: data.settings,
    profileUpdatedAt: timestamps.profileUpdatedAt ?? data.profile?.createdAt ?? null,
    characterUpdatedAt: timestamps.characterUpdatedAt ?? (data.profile?.character ? data.profile.createdAt : null),
    settingsUpdatedAt: timestamps.settingsUpdatedAt,
    savedAt: now.toISOString(),
  }
}

const AGE_ORDER: Record<AgeRange, number> = { ate12: 0, '13a17': 1, '18mais': 2 }

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}

function texto(v: unknown): string | null {
  return typeof v === 'string' && v ? v : null
}

/** Perfil vindo da nuvem, saneado com as mesmas regras do perfil local. */
function sanitizeProfile(raw: unknown): Profile | null {
  if (!isRecord(raw)) return null
  const nickname = typeof raw.nickname === 'string' ? sanitizeNickname(raw.nickname) : ''
  if (nickname.length < 2 || typeof raw.id !== 'string' || !raw.id) return null
  const ageRange: AgeRange = raw.ageRange === 'ate12' || raw.ageRange === '13a17' || raw.ageRange === '18mais' ? raw.ageRange : '18mais'
  const character = isRecord(raw.character) && typeof raw.character.name === 'string'
    ? migrateCharacter(raw.character as unknown as CharacterAppearance)
    : undefined
  const previousCharacter = isRecord(raw.previousCharacter) && typeof raw.previousCharacter.name === 'string'
    ? migrateCharacter(raw.previousCharacter as unknown as CharacterAppearance)
    : undefined
  return {
    id: raw.id,
    nickname,
    avatar: typeof raw.avatar === 'string' && raw.avatar ? raw.avatar : 'lamp',
    ageRange,
    createdAt: texto(raw.createdAt) ?? new Date(0).toISOString(),
    storage: 'local',
    ...(character ? { character } : {}),
    ...(previousCharacter ? { previousCharacter } : {}),
  }
}

function sanitizeSettings(raw: unknown): Settings {
  if (!isRecord(raw)) return { ...DEFAULT_SETTINGS }
  const s = raw as Partial<Settings>
  return {
    fontScale: s.fontScale === 'grande' || s.fontScale === 'extra' ? s.fontScale : 'normal',
    highContrast: s.highContrast === true,
    reduceMotion: s.reduceMotion === true,
    showTimer: s.showTimer === true,
    readAloud: s.readAloud !== false,
    onboardingDone: s.onboardingDone === true,
    graphics: s.graphics === 'alta' || s.graphics === 'leve' || s.graphics === '2d' ? s.graphics : 'auto',
  }
}

/**
 * Valida um envelope vindo da nuvem. Qualquer coisa fora do formato vira
 * `null` (tratado como "nuvem vazia"): um save corrompido nunca apaga o local.
 */
export function parseCloudSave(raw: unknown): CloudSave | null {
  if (!isRecord(raw) || raw.version !== CLOUD_SAVE_VERSION) return null
  if (!isRecord(raw.progress)) return null
  return {
    version: CLOUD_SAVE_VERSION,
    profile: sanitizeProfile(raw.profile),
    progress: migrateProgress(raw.progress as Partial<Progress>),
    settings: sanitizeSettings(raw.settings),
    profileUpdatedAt: texto(raw.profileUpdatedAt),
    characterUpdatedAt: texto(raw.characterUpdatedAt),
    settingsUpdatedAt: texto(raw.settingsUpdatedAt),
    savedAt: texto(raw.savedAt) ?? new Date(0).toISOString(),
  }
}

function maisRecente(a: string | null, b: string | null): 'a' | 'b' {
  if (!a) return 'b'
  if (!b) return 'a'
  return a >= b ? 'a' : 'b'
}

function maxData(a: string | null, b: string | null): string | null {
  if (!a) return b
  if (!b) return a
  return a >= b ? a : b
}

/** União de mapas id → data, ficando com a data mais antiga de cada id. */
function uniaoDatas(a: Record<string, string>, b: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = { ...a }
  for (const [id, data] of Object.entries(b)) {
    if (!out[id] || data < out[id]) out[id] = data
  }
  return out
}

function mesclarFases(
  a: Record<string, ExperienceProgress>,
  b: Record<string, ExperienceProgress>,
): Record<string, ExperienceProgress> {
  const out: Record<string, ExperienceProgress> = {}
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[id]
    const y = b[id]
    if (!x || !y) {
      out[id] = { ...(x ?? y) }
      continue
    }
    out[id] = {
      completed: x.completed || y.completed,
      bestStars: Math.max(x.bestStars, y.bestStars),
      bestScore: Math.max(x.bestScore, y.bestScore),
      attempts: Math.max(x.attempts, y.attempts),
    }
  }
  return out
}

/** Histórico unido por id (sem duplicar), mais recente primeiro, no limite do jogo. */
function mesclarHistorico(a: MatchRecord[], b: MatchRecord[]): MatchRecord[] {
  const porId = new Map<string, MatchRecord>()
  for (const h of [...a, ...b]) {
    const atual = porId.get(h.id)
    if (!atual || h.score > atual.score || h.xp > atual.xp || h.correct > atual.correct) porId.set(h.id, h)
  }
  return [...porId.values()].sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : 0)).slice(0, 50)
}

/**
 * Mescla dois progressos sem perder nada: tudo é união ou máximo.
 * XP usa o maior (somar contaria duas vezes o mesmo ganho sincronizado).
 */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const base = emptyProgress()
  const dailyLog = new Map<string, Progress['daily']['log'][number]>()
  for (const e of [...a.daily.log, ...b.daily.log]) {
    const atual = dailyLog.get(e.day)
    if (!atual || e.xp > atual.xp) dailyLog.set(e.day, e)
  }
  const review: Progress['review'] = {}
  for (const id of new Set([...Object.keys(a.review), ...Object.keys(b.review)])) {
    const x = a.review[id]
    const y = b.review[id]
    if (!x || !y) {
      review[id] = { ...(x ?? y) }
      continue
    }
    const recente = x.lastSeen >= y.lastSeen ? x : y
    review[id] = {
      seen: Math.max(x.seen, y.seen),
      wrong: Math.max(x.wrong, y.wrong),
      lastWrong: recente.lastWrong,
      lastSeen: recente.lastSeen,
    }
  }
  const byMode: Progress['free']['byMode'] = {}
  for (const modo of new Set([...Object.keys(a.free.byMode), ...Object.keys(b.free.byMode)])) {
    const x = a.free.byMode[modo as keyof Progress['free']['byMode']]
    const y = b.free.byMode[modo as keyof Progress['free']['byMode']]
    byMode[modo as keyof Progress['free']['byMode']] = {
      played: Math.max(x?.played ?? 0, y?.played ?? 0),
      best: Math.max(x?.best ?? 0, y?.best ?? 0),
    }
  }
  const byType: Progress['stats']['byType'] = {}
  for (const tipo of new Set([...Object.keys(a.stats.byType), ...Object.keys(b.stats.byType)])) {
    const x = a.stats.byType[tipo as keyof Progress['stats']['byType']]
    const y = b.stats.byType[tipo as keyof Progress['stats']['byType']]
    byType[tipo as keyof Progress['stats']['byType']] = {
      answered: Math.max(x?.answered ?? 0, y?.answered ?? 0),
      correct: Math.max(x?.correct ?? 0, y?.correct ?? 0),
    }
  }
  const streakRecente = (a.streak.lastDay ?? '') >= (b.streak.lastDay ?? '') ? a.streak : b.streak
  const practiceRecente = (a.practice.day ?? '') >= (b.practice.day ?? '') ? a.practice : b.practice
  const practiceMesmoDia = a.practice.day && a.practice.day === b.practice.day
  const unlocked = uniaoDatas(a.items.unlocked, b.items.unlocked)
  const unseen = [...new Set([...a.items.unseen, ...b.items.unseen])].filter((id) => id in unlocked)
  return {
    ...base,
    xp: Math.max(a.xp, b.xp),
    experiences: mesclarFases(a.experiences, b.experiences),
    lastExperienceId: a.lastExperienceId ?? b.lastExperienceId,
    achievements: uniaoDatas(a.achievements, b.achievements),
    history: mesclarHistorico(a.history, b.history),
    streak: {
      current: streakRecente.current,
      best: Math.max(a.streak.best, b.streak.best, streakRecente.current),
      lastDay: maxData(a.streak.lastDay, b.streak.lastDay),
    },
    daily: {
      lastCompletedDay: maxData(a.daily.lastCompletedDay, b.daily.lastCompletedDay),
      completedCount: Math.max(a.daily.completedCount, b.daily.completedCount),
      log: [...dailyLog.values()].sort((x, y) => (x.day < y.day ? 1 : -1)).slice(0, 60),
    },
    practice: practiceMesmoDia
      ? { day: a.practice.day, xp: Math.max(a.practice.xp, b.practice.xp) }
      : { ...practiceRecente },
    chests: uniaoDatas(a.chests, b.chests),
    library: {
      characters: uniaoDatas(a.library.characters, b.library.characters),
      places: uniaoDatas(a.library.places, b.library.places),
    },
    worldsSeen: [...new Set([...a.worldsSeen, ...b.worldsSeen])],
    mapCursor: a.mapCursor ?? b.mapCursor,
    review,
    bestAnswerStreak: Math.max(a.bestAnswerStreak, b.bestAnswerStreak),
    currentAnswerStreak: Math.max(a.currentAnswerStreak, b.currentAnswerStreak),
    multiplayer: {
      demoMatches: Math.max(a.multiplayer.demoMatches, b.multiplayer.demoMatches),
      demoWins: Math.max(a.multiplayer.demoWins, b.multiplayer.demoWins),
    },
    items: { unlocked, unseen },
    quiz: { nodes: mesclarFases(a.quiz.nodes, b.quiz.nodes) },
    free: {
      matches: Math.max(a.free.matches, b.free.matches),
      byMode,
      oneClueHits: Math.max(a.free.oneClueHits, b.free.oneClueHits),
      bestTimeAttack: Math.max(a.free.bestTimeAttack, b.free.bestTimeAttack),
    },
    stats: {
      answered: Math.max(a.stats.answered, b.stats.answered),
      correct: Math.max(a.stats.correct, b.stats.correct),
      perfectExperiences: Math.max(a.stats.perfectExperiences, b.stats.perfectExperiences),
      byType,
    },
  }
}

function mesmoPersonagem(x?: CharacterAppearance, y?: CharacterAppearance): boolean {
  return JSON.stringify(x ?? null) === JSON.stringify(y ?? null)
}

/**
 * Mescla o save local com o da nuvem.
 * - Nuvem vazia (sem perfil e sem progresso): o local vence inteiro.
 * - Sem perfil local: o perfil da nuvem é adotado.
 * - Com os dois: progresso por união/máximos; perfil e personagem pelo
 *   carimbo mais recente, com o personagem perdedor em `previousCharacter`;
 *   a faixa etária fica sempre na mais restritiva (aviso de responsável).
 */
export function mergeCloudSaves(local: CloudSave, nuvem: CloudSave | null, now: Date = new Date()): CloudSave {
  if (!nuvem) return { ...local, savedAt: now.toISOString() }
  const progress = mergeProgress(local.progress, nuvem.progress)

  let profile: Profile | null
  if (!local.profile) profile = nuvem.profile
  else if (!nuvem.profile) profile = local.profile
  else {
    const vencedor = maisRecente(local.profileUpdatedAt ?? local.profile.createdAt, nuvem.profileUpdatedAt ?? nuvem.profile.createdAt) === 'a'
      ? local.profile
      : nuvem.profile
    const idade = AGE_ORDER[local.profile.ageRange] <= AGE_ORDER[nuvem.profile.ageRange]
      ? local.profile.ageRange
      : nuvem.profile.ageRange
    const charLocal = local.profile.character
    const charNuvem = nuvem.profile.character
    let character: CharacterAppearance | undefined
    let previousCharacter: CharacterAppearance | undefined
    if (charLocal && charNuvem && !mesmoPersonagem(charLocal, charNuvem)) {
      const localVence = maisRecente(
        local.characterUpdatedAt ?? local.profile.createdAt,
        nuvem.characterUpdatedAt ?? nuvem.profile.createdAt,
      ) === 'a'
      character = localVence ? charLocal : charNuvem
      // o outro personagem não some: fica como "aparência anterior" restaurável
      previousCharacter = localVence ? charNuvem : charLocal
    } else {
      character = charLocal ?? charNuvem
      previousCharacter = vencedor.previousCharacter
        ?? (vencedor === local.profile ? nuvem.profile.previousCharacter : local.profile.previousCharacter)
      if (mesmoPersonagem(character, previousCharacter)) previousCharacter = undefined
    }
    profile = {
      ...vencedor,
      ageRange: idade,
      createdAt: local.profile.createdAt <= nuvem.profile.createdAt ? local.profile.createdAt : nuvem.profile.createdAt,
      storage: 'local',
      ...(character ? { character } : {}),
      ...(previousCharacter ? { previousCharacter } : {}),
    }
    if (!character) delete profile.character
    if (!previousCharacter) delete profile.previousCharacter
  }

  const settingsVencedor = maisRecente(local.settingsUpdatedAt, nuvem.settingsUpdatedAt) === 'a' ? local.settings : nuvem.settings
  return {
    version: CLOUD_SAVE_VERSION,
    profile,
    progress,
    settings: { ...settingsVencedor, onboardingDone: local.settings.onboardingDone || nuvem.settings.onboardingDone },
    profileUpdatedAt: maxData(local.profileUpdatedAt, nuvem.profileUpdatedAt),
    characterUpdatedAt: maxData(local.characterUpdatedAt, nuvem.characterUpdatedAt),
    settingsUpdatedAt: maxData(local.settingsUpdatedAt, nuvem.settingsUpdatedAt),
    savedAt: now.toISOString(),
  }
}
