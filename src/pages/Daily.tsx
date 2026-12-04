import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { QuizRunner } from '../components/quiz/QuizRunner'
import { Notice } from '../components/ui'
import { canClaimDaily, dailyQuestions, DAILY_SIZE } from '../services/game/daily'
import { DAILY_BONUS } from '../services/game/scoring'
import { visibleStreak } from '../services/game/streak'
import { useGame } from '../state/GameContext'
import { ANDROID } from '../plataforma'
import { PaginaAventura } from '../components/map/aventura/PaginaAventura'
import { QuadroArte } from '../components/map/aventura/QuadroArte'
import { CENARIO_ESCRIBAS } from '../data/mapas/cenarios'

function formatDay(day: string) {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })
}

export default function Daily() {
  const { progress, dailyContext } = useGame()
  const ctx = dailyContext()
  const questions = useMemo(() => dailyQuestions(ctx.day), [ctx.day])
  const [playing, setPlaying] = useState(false)
  const claimable = canClaimDaily(progress, ctx.day)
  const streak = visibleStreak(progress.streak, ctx.day)

  if (playing) {
    return <QuizRunner questions={questions} title="Desafio diário" mode="diario" exitTo="/painel" replayTo="/diario" rules={{ lives: 0 }} />
  }

  return (
    <PaginaAventura titulo="Desafio diário" subtitulo={formatDay(ctx.day)} icone="calendar" cenario={CENARIO_ESCRIBAS} estreita>
      <QuadroArte art="place-catherine">
        <p className="eyebrow">{formatDay(ctx.day)}</p>
        <h1>Desafio diário</h1>
        <p>
          {DAILY_SIZE} perguntas de toda a Bíblia, iguais para todos os jogadores no mesmo dia. A recompensa especial
          (+{DAILY_BONUS} XP além dos pontos) vale uma vez por dia.
        </p>
        <div className="journey-meter">
          <div><span className="meter-n">{streak}</span><span className="small">{streak === 1 ? 'dia seguido' : 'dias seguidos'}</span></div>
          <div><span className="meter-n">{progress.daily.completedCount}</span><span className="small">desafios concluídos</span></div>
        </div>
        <div className="hero-actions">
          {claimable ? (
            <button type="button" className="btn btn-gold btn-lg" onClick={() => setPlaying(true)}>Começar <Icon name="play" size={18} /></button>
          ) : (
            <>
              <button type="button" className="btn btn-outline btn-lg" onClick={() => setPlaying(true)}>Treinar novamente (sem recompensa)</button>
              <Link to="/quiz/treino" className="btn btn-gold btn-lg">Ir para o Modo Quiz</Link>
            </>
          )}
        </div>
      </QuadroArte>
      <div className="stack-lg">
        {!claimable && !ctx.clockSuspicious && (
          <Notice tone="info" icon="check" title="Desafio de hoje concluído">Volte amanhã para um novo conjunto e para manter sua sequência.</Notice>
        )}
        {ctx.clockSuspicious && (
          <Notice tone="warn" icon="clock" title="Data do aparelho anterior ao último desafio">
            A data deste aparelho parece ter voltado no tempo. A recompensa diária fica bloqueada até a data atual
            passar do último desafio recompensado.
          </Notice>
        )}
        <section aria-labelledby="log">
          <h2 id="log" className="section-title">Desafios realizados</h2>
          {progress.daily.log.length === 0 ? (
            <p className="panel muted">Nenhum desafio diário concluído ainda.</p>
          ) : (
            <ul className="history">
              {progress.daily.log.slice(0, 14).map((d) => (
                <li key={d.day} className="history-item">
                  <strong>{formatDay(d.day)}</strong>
                  <div className="history-right">
                    <span className="small">{d.correct}/{d.total} acertos</span>
                    <span className="small gold">+{d.xp} XP</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <p className="small muted av-nota">
          {ANDROID
            ? 'A data vem do seu aparelho, com proteção contra retrocesso do relógio.'
            : 'Nesta versão a data vem do seu aparelho, com proteção contra retrocesso do relógio. Na versão online, o dia e a recompensa serão validados pelo servidor.'}
        </p>
      </div>
    </PaginaAventura>
  )
}
