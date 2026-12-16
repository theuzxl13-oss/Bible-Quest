import { useState } from 'react'
import { Icon } from './Icon'
import { Notice } from './ui'
import { useGame } from '../state/GameContext'

/** "G" do Google em SVG (sem baixar imagem de fora). */
export function GoogleMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  )
}

function textoStatus(status: string, lastSyncedAt: string | null): string {
  if (status === 'sincronizando') return 'Sincronizando com a nuvem…'
  if (status === 'pendente') return 'Alterações guardadas neste aparelho, aguardando sincronizar. Tentaremos de novo quando houver conexão.'
  if (status === 'sincronizado' && lastSyncedAt) {
    return `Progresso sincronizado em ${new Date(lastSyncedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.`
  }
  return 'Progresso sincronizado com a sua conta.'
}

/**
 * Painel da conta Google opcional (telas Entrar e Perfil).
 * Sem configuração do Supabase neste build, o botão aparece indisponível e o
 * jogo segue como convidado — nada é prometido além do que existe.
 */
export function PainelContaGoogle({
  variante,
  onDeleted,
}: {
  variante: 'entrar' | 'perfil'
  onDeleted?: () => void
}) {
  const { cloud, profile, signInWithGoogle, syncNow, signOutCloud, deleteCloudAccount } = useGame()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [confirmandoApagar, setConfirmandoApagar] = useState(false)
  const [palavra, setPalavra] = useState('')

  const run = async (acao: string, fn: () => Promise<void>) => {
    setBusy(acao)
    setError('')
    try {
      await fn()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo não deu certo. Tente de novo.')
    } finally {
      setBusy('')
    }
  }

  if (!cloud.user) {
    return (
      <div className="conta-google stack">
        <h2>Entrar com Google</h2>
        <p className="muted">
          Opcional: com a conta Google, seu personagem e seu progresso ficam guardados na nuvem e você continua de
          onde parou em outro aparelho. Sem conta, você joga como convidado e tudo fica só neste aparelho.
        </p>
        <button
          type="button"
          className="btn btn-google btn-block btn-lg"
          disabled={!cloud.configured || busy !== ''}
          onClick={() => void run('entrar', signInWithGoogle)}
          aria-describedby={!cloud.configured ? 'google-indisponivel' : undefined}
        >
          <GoogleMark /> {busy === 'entrar' ? 'Abrindo o Google…' : 'Entrar com Google'}
        </button>
        {!cloud.configured && (
          <p id="google-indisponivel" className="small muted">
            O login com Google ainda não foi configurado nesta versão. Por enquanto, jogue como convidado: seu
            progresso fica salvo neste aparelho.
          </p>
        )}
        <p className="small muted">
          Crianças só devem entrar com a conta de um responsável, com ele por perto. Nunca pedimos sua senha: a
          entrada acontece na página do Google.
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
    )
  }

  const user = cloud.user
  return (
    <div className="conta-google stack">
      <h2>Conta Google</h2>
      <div className="conta-google-id">
        {user.avatarUrl ? (
          <img className="conta-google-foto" src={user.avatarUrl} alt="" width={44} height={44} referrerPolicy="no-referrer" />
        ) : (
          <span className="conta-google-foto conta-google-foto-vazia" aria-hidden="true">
            <GoogleMark size={24} />
          </span>
        )}
        <div>
          <p className="conta-google-nome">{user.name ?? 'Conta Google conectada'}</p>
          {user.email && <p className="small muted">{user.email}</p>}
        </div>
      </div>
      <p className="small" role="status">
        <Icon name="check" size={16} /> {textoStatus(cloud.status, cloud.lastSyncedAt)}
      </p>
      {variante === 'entrar' && !profile && (
        <p className="muted">
          Você já entrou com Google. Agora crie seu perfil de aventureiro no formulário: ele fica ligado à sua conta e
          sincroniza automaticamente.
        </p>
      )}
      {cloud.error && (
        <Notice tone="warn" icon="info" title="Sincronização pendente">
          {cloud.error}
        </Notice>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="row-actions">
        <button type="button" className="btn btn-outline btn-sm" disabled={busy !== ''} onClick={() => void run('sync', syncNow)}>
          {busy === 'sync' ? 'Sincronizando…' : 'Sincronizar agora'}
        </button>
        <button type="button" className="btn btn-outline btn-sm" disabled={busy !== ''} onClick={() => void run('sair', signOutCloud)}>
          Sair da conta
        </button>
      </div>
      <p className="small muted">Ao sair, o jogo continua neste aparelho como convidado, com o mesmo progresso.</p>

      {variante === 'perfil' && (
        <div className="conta-google-apagar">
          {!confirmandoApagar ? (
            <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmandoApagar(true)}>
              <Icon name="trash" size={16} /> Apagar minha conta e meus dados
            </button>
          ) : (
            <div className="notice notice-warn confirm" role="alertdialog" aria-labelledby="apagar-conta-t">
              <p id="apagar-conta-t">
                <strong>Apagar a conta do Bible Quest?</strong> Isso apaga, sem volta, a conta do jogo, o progresso
                guardado na nuvem e os dados deste aparelho. Sua conta do Google em si <strong>não</strong> é apagada.
              </p>
              <label className="field">
                <span>Para confirmar, digite APAGAR</span>
                <input
                  value={palavra}
                  onChange={(e) => setPalavra(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="characters"
                  placeholder="APAGAR"
                />
              </label>
              <div className="row-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  autoFocus
                  onClick={() => {
                    setConfirmandoApagar(false)
                    setPalavra('')
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={palavra.trim() !== 'APAGAR' || busy !== ''}
                  onClick={() =>
                    void run('apagar', async () => {
                      await deleteCloudAccount()
                      onDeleted?.()
                    })
                  }
                >
                  {busy === 'apagar' ? 'Apagando…' : 'Apagar conta definitivamente'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
