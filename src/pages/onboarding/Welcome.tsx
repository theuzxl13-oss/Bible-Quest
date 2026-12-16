import { Link, Navigate, useLocation } from 'react-router-dom'
import { Icon } from '../../components/Icon'
import { useGame } from '../../state/GameContext'
import { StepBar } from './StepBar'
import { FaixaBordada } from './moldura'
import { PlayerCharacter } from '../../components/character/PlayerCharacter'
import { CenarioFundo } from '../../components/map/aventura/CenarioFundo'
import { CENARIO_PAGINAS } from '../../data/mapas/cenarios'

/**
 * Etapa 1 — boas-vindas: tela de abertura do jogo. O vale claro do acampamento
 * ao fundo e o brasão do título em madeira e pergaminho. Quem já tem
 * personagem o vê parado junto ao brasão (sem a antiga animação de aceno).
 */
export default function Welcome() {
  const { profile } = useGame()
  const { pathname } = useLocation()
  if (pathname === '/' && profile?.character) return <Navigate to="/painel" replace />
  const next = !profile ? '/entrar' : !profile.character ? '/personagem' : '/painel'
  return (
    <section className="av-pagina av-abertura">
      <CenarioFundo cenario={CENARIO_PAGINAS.entrada} />
      <div className="container av-abertura-corpo">
        {!profile?.character && <StepBar current={1} />}
        <div className="av-brasao">
          <p className="av-brasao-selo">Kzann Tech apresenta</p>
          <h1 className="av-brasao-titulo">Bible Quest</h1>
          <p className="av-brasao-lema">Uma jornada pelas Escrituras.</p>
          <FaixaBordada style={{ width: '72%', marginTop: 8 }} />
        </div>
        {profile?.character && (
          <div className="welcome-char">
            <PlayerCharacter live size={198} pose="idle" title={`${profile.character.name}, pronto para a jornada`} />
          </div>
        )}
        <div className="panel av-abertura-painel stack" style={{ borderRadius: 20, padding: '20px 22px' }}>
          <FaixaBordada style={{ width: '56%', justifySelf: 'center' }} />
          <p>Prepare-se para explorar as Escrituras, conhecer grandes histórias e iniciar sua própria jornada.</p>
          <Link to={next} className="btn btn-gold btn-lg btn-block">
            {profile?.character ? 'Continuar jornada' : 'Começar jornada'} <Icon name="arrowRight" />
          </Link>
          <p className="small muted">Seu progresso fica salvo neste aparelho; entrar com Google é opcional, para sincronizar entre aparelhos. Não pedimos telefone nem data de nascimento.</p>
        </div>
      </div>
    </section>
  )
}
