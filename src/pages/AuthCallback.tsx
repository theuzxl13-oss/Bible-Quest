import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { PaginaAventura } from '../components/map/aventura/PaginaAventura'
import { CENARIO_PAGINAS } from '../data/mapas/cenarios'
import { GoogleMark } from '../components/ContaGoogle'
import { useGame } from '../state/GameContext'

/**
 * Retorno do login com Google na web.
 * A página estática public/auth/callback/ repassa o `?code=...` do Supabase
 * para esta rota (#/auth/callback?code=...), porque o jogo usa HashRouter.
 * Aqui o código é trocado pela sessão e o save é mesclado/sincronizado.
 */
export default function AuthCallback() {
  const { handleAuthCallback } = useGame()
  const location = useLocation()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    const url = `${window.location.origin}${window.location.pathname}${location.search}${window.location.hash}`
    handleAuthCallback(url)
      .then((profile) => {
        navigate(profile ? (profile.character ? '/painel' : '/personagem') : '/entrar', { replace: true })
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Não foi possível concluir a entrada com Google.')
      })
  }, [handleAuthCallback, location.search, navigate])

  return (
    <PaginaAventura titulo="Entrar com Google" subtitulo="Concluindo sua entrada" icone="user" cenario={CENARIO_PAGINAS.entrada}>
      <section className="panel stack auth-retorno" aria-live="polite">
        <GoogleMark size={40} />
        {error ? (
          <>
            <h1>Não foi possível entrar</h1>
            <p className="form-error" role="alert">
              {error}
            </p>
            <p className="muted">Seu progresso neste aparelho continua guardado. Você pode tentar de novo ou jogar como convidado.</p>
            <Link to="/entrar" className="btn btn-gold btn-lg">
              Voltar para Entrar
            </Link>
          </>
        ) : (
          <>
            <h1>Concluindo sua entrada…</h1>
            <p className="muted">Estamos ligando sua conta Google ao seu aventureiro e sincronizando seu progresso, sem perder nada.</p>
          </>
        )}
      </section>
    </PaginaAventura>
  )
}
