import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import type { CharacterAppearance } from '../../types'
import { Character, type CharacterViewApi } from '../../components/character/Character'
import { Icon } from '../../components/Icon'
import { BASES, newAppearance } from '../../data/character/bases'
import { useGame } from '../../state/GameContext'
import { StepBar } from './StepBar'
import { FaixaBordada } from './moldura'
import { identidadeFixa, restaurarOriginal } from '../../services/game/aparencia'
import { PaginaAventura } from '../../components/map/aventura/PaginaAventura'
import { CENARIO_PAGINAS } from '../../data/mapas/cenarios'

/*
 * PERSONALIZAR O PERSONAGEM
 * Identidade fixa (14/12/2026): só há dois personagens, o masculino e o
 * feminino da imagem-conceito. Nesta versão (15/12/2026, para lançar
 * logo) o personagem fica travado exatamente como está, sem mudar de
 * roupa: o Personalizar mostra só o escolhido e só muda o nome —
 * nada de roupa, cores, acessórios, corpo, pele, rosto, cabelo, barba
 * ou expressão (o rosto fica travado no original, sem deformar). A
 * troca de roupa fica para uma atualização futura.
 * Trocar entre os dois personagens é nas Configurações. Nada é salvo
 * até confirmar.
 */

export default function Wardrobe({ mode }: { mode: 'criar' | 'editar' }) {
  const { profile, saveCharacter } = useGame()
  const navigate = useNavigate()
  const location = useLocation()
  const baseId = (location.state as { base?: string } | null)?.base ?? BASES[0].id
  const saved = profile?.character
  const [draft, setDraft] = useState<CharacterAppearance>(() => identidadeFixa(saved ?? newAppearance(baseId, profile?.nickname ?? '')))
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const changed = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved])
  const [created, setCreated] = useState(false)
  const viewer = useRef<CharacterViewApi>(null)
  const [spin, setSpin] = useState(false)

  // Só segue para a Central depois que o personagem salvo estiver no estado.
  useEffect(() => {
    if (created && saved) navigate('/painel', { replace: true })
  }, [created, saved, navigate])

  if (!profile) return <Navigate to="/entrar" replace />
  if (created) return null
  if (mode === 'criar' && saved) return <Navigate to="/guarda-roupa" replace />
  if (mode === 'editar' && !saved) return <Navigate to="/personagem" replace />

  const update = (next: CharacterAppearance) => {
    setDraft(next)
    setStatus('')
  }

  const confirmar = () => {
    if (draft.name.trim().length < 2) {
      setError('Dê um nome ao seu personagem (pelo menos 2 letras).')
      return
    }
    setError('')
    saveCharacter(draft)
    if (mode === 'criar') setCreated(true)
    else setStatus('Personagem salvo. Ele já aparece em todas as telas do jogo.')
  }

  const cancelar = () => {
    if (mode === 'criar') navigate('/personagem')
    else {
      if (saved) setDraft(identidadeFixa(saved))
      navigate(-1)
    }
  }

  const padrao = () => {
    update(restaurarOriginal(draft))
    setStatus('Personagem original restaurado (ainda não salvo).')
  }

  return (
    <PaginaAventura
      titulo="Personalizar"
      subtitulo={mode === 'criar' ? 'Último passo antes da jornada' : 'Nome do personagem'}
      icone="tunica"
      cenario={mode === 'criar' ? CENARIO_PAGINAS.entrada : CENARIO_PAGINAS.guardaRoupa}
      voltar={mode === 'criar' ? { para: '/personagem', rotulo: 'Voltar à escolha do personagem' } : undefined}
    >
      <div className="wardrobe stack-lg">
        {mode === 'criar' && <StepBar current={4} />}
        <header className="page-header">
          <p className="eyebrow">Personalização</p>
          <h1>{mode === 'criar' ? 'Personalize seu aventureiro' : 'Personalizar personagem'}</h1>
          <p className="page-header-lead">
            Escolha o nome do seu personagem. Ele acompanha você em todas as telas do jogo, exatamente como ele é.
          </p>
        </header>

        <div className="wardrobe-grid">
          <div className="wardrobe-preview panel" style={{ borderRadius: 22 }}>
            <FaixaBordada style={{ width: '78%', marginBottom: 6, position: 'relative', zIndex: 1 }} />
            <div className="creator-glow" aria-hidden="true" />
            <div className="wardrobe-stage">
              <Character ref={viewer} live controls autoRotate={spin} appearance={draft} size={352} pose="idle" title={`Prévia de ${draft.name || 'seu personagem'}. Arraste para girar.`} />
            </div>
            <div className="view-controls" role="group" aria-label="Visualização do personagem">
              <button type="button" className="chip" onClick={() => viewer.current?.setView('frente')}>Frente</button>
              <button type="button" className="chip" onClick={() => viewer.current?.setView('lado')}>Lado</button>
              <button type="button" className="chip" onClick={() => viewer.current?.setView('costas')}>Costas</button>
              <button type="button" className={`chip ${spin ? 'is-on' : ''}`} aria-pressed={spin} onClick={() => { setSpin(!spin); viewer.current?.setAutoRotate(!spin) }}>Girar 360°</button>
              <button type="button" className="chip" aria-label="Aproximar" onClick={() => viewer.current?.zoom(0.8)}>+</button>
              <button type="button" className="chip" aria-label="Afastar" onClick={() => viewer.current?.zoom(1.25)}>−</button>
            </div>
            <FaixaBordada style={{ width: 150, height: 8, marginTop: 4 }} />
            <p className="creator-name">{draft.name || 'Sem nome'}</p>
            <p className="small muted">
              Este é o personagem escolhido, exatamente como ele é: nesta versão só o nome muda.
              Para trocar entre o masculino e o feminino, use as Configurações.
            </p>
          </div>

          <div className="panel wardrobe-panel">
            <div className="stack">
              <div className="field">
                <label htmlFor="char-name">Nome do personagem</label>
                <input id="char-name" value={draft.name} maxLength={20} onChange={(e) => update({ ...draft, name: e.target.value })} placeholder="Ex.: Tobias, Lia, Ana..." />
              </div>
            </div>
          </div>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}
        <p className="small" role="status" aria-live="polite">{status}</p>
        <div className="row-actions wardrobe-actions">
          <button type="button" className="btn btn-ghost" onClick={cancelar}>Cancelar</button>
          <button type="button" className="btn btn-outline" onClick={padrao}>Restaurar aparência original</button>
          {mode === 'editar' && (
            <button type="button" className="btn btn-outline" disabled={!profile.previousCharacter} onClick={() => profile.previousCharacter && update(identidadeFixa(profile.previousCharacter))}>
              Restaurar aparência anterior
            </button>
          )}
          {mode === 'criar' ? (
            <button type="button" className="btn btn-gold btn-lg" onClick={confirmar}>Finalizar personagem <Icon name="check" /></button>
          ) : (
            <button type="button" className="btn btn-gold btn-lg" disabled={!changed} onClick={confirmar}>Salvar personagem</button>
          )}
        </div>
      </div>
    </PaginaAventura>
  )
}
