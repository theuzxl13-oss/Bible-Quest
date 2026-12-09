import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Character } from '../../components/character/Character'
import { Icon } from '../../components/Icon'
import { BASES, newAppearance } from '../../data/character/bases'
import { useGame } from '../../state/GameContext'
import { StepBar } from './StepBar'
import { FaixaBordada } from './moldura'
import { PaginaAventura } from '../../components/map/aventura/PaginaAventura'
import { CENARIO_PAGINAS } from '../../data/mapas/cenarios'

/** Etapa 3 — escolha do personagem-base. */
export default function CharacterBase() {
  const { profile } = useGame()
  const navigate = useNavigate()
  const [base, setBase] = useState(BASES[0].id)
  if (profile?.character) return <Navigate to="/guarda-roupa" replace />
  const name = profile?.nickname ?? ''

  return (
    <PaginaAventura titulo="Seu personagem" subtitulo="Quem vai percorrer a jornada?" icone="user" cenario={CENARIO_PAGINAS.entrada} voltar={{ para: '/boas-vindas', rotulo: 'Voltar às boas-vindas' }}>
      <div className="onb-bases stack-lg">
        <StepBar current={3} />
        <header className="page-header">
          <p className="eyebrow">Escolha do personagem</p>
          <h1>Quem vai percorrer a jornada?</h1>
          <p className="page-header-lead">
            Escolha quem vai representar você no universo Bible Quest. Não é um personagem bíblico: é você, acompanhando as
            histórias e aprendendo sobre as Escrituras. No próximo passo você escolhe cabelo, barba, rosto, roupas e acessórios.
          </p>
        </header>
        <FaixaBordada style={{ justifySelf: 'center' }} />
        <fieldset className="base-grid-wrap">
          <legend className="sr-only">Personagem-base</legend>
          <div className="base-grid">
            {BASES.map((b) => (
              <label key={b.id} className={`base-card ${base === b.id ? 'is-on' : ''}`}>
                <input type="radio" name="base" value={b.id} checked={base === b.id} onChange={() => setBase(b.id)} />
                <span className="base-stage"><Character appearance={newAppearance(b.id, name)} size={168} pose={base === b.id ? 'idle' : 'still'} /></span>
                <strong>{b.label}</strong>
                <span className="small muted">{b.description}</span>
                {base === b.id && <span className="chip is-on">Escolhido</span>}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="row-actions">
          <button type="button" className="btn btn-gold btn-lg" onClick={() => navigate('/personagem/personalizar', { state: { base } })}>
            Personalizar <Icon name="arrowRight" />
          </button>
        </div>
      </div>
    </PaginaAventura>
  )
}
