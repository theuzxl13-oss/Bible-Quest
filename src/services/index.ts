import { LocalAuthService, type AuthService } from './auth'
import { BrowserLocalStore, type KeyValueStore } from './storage/keyValueStore'
import {
  LocalProgressRepository,
  LocalSettingsRepository,
  type ProgressRepository,
  type SettingsRepository,
} from './storage/repositories'
import { LocalProfileRepository } from './storage/repositories'
import { LocalContentRepository, type ContentRepository } from './content'
import { LocalDailyService, type DailyService } from './game/daily'
import { SupabaseCloudClient } from './cloud/supabase'

/**
 * Conjunto de serviços injetado na aplicação.
 * O jogo é local primeiro; `cloud` é a conta Google opcional (Supabase).
 * Sem as variáveis VITE_SUPABASE_* o cliente fica desligado e tudo segue
 * como convidado, só neste aparelho.
 */
export interface Services {
  auth: AuthService
  progress: ProgressRepository
  settings: SettingsRepository
  content: ContentRepository
  daily: DailyService
  cloud: SupabaseCloudClient
  /** Abre o endereço de autorização do Google. Injetável nos testes. */
  openAuthUrl?: (url: string) => Promise<void> | void
}

export function createLocalServices(store: KeyValueStore = new BrowserLocalStore(), now?: () => Date): Services {
  return {
    content: new LocalContentRepository(store),
    daily: new LocalDailyService(now),
    auth: new LocalAuthService(new LocalProfileRepository(store)),
    progress: new LocalProgressRepository(store),
    settings: new LocalSettingsRepository(store),
    cloud: new SupabaseCloudClient(store, undefined, { now }),
  }
}
