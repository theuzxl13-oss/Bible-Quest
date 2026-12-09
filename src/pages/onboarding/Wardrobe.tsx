import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import type { BeardStyle, BodyBuild, CharacterAppearance, FaceStyle, HairStyle } from '../../types'
import { Character, type CharacterViewApi } from '../../components/character/Character'
import { DYES, beardOf, bodyOf } from '../../data/character/look'
import { Icon } from '../../components/Icon'
import { BASES, HAIR_COLORS, HAIR_COLOR_LABEL, SKIN_TONES, newAppearance } from '../../data/character/bases'
import { ITEMS, PLACE_LABEL, type CharacterItem, type ItemSlot } from '../../data/character/items'
import { equipItem, isEquipped, isItemUnlocked, requirementLabel, unequipItem } from '../../services/game/items'
import { useGame } from '../../state/GameContext'
import { StepBar } from './StepBar'
import { FaixaBordada } from './moldura'
import { SeletorDeCor } from '../../components/character/editor/SeletorDeCor'
import { EXPRESSOES, REGIOES_COR, definirCor, definirExpressao, restaurarOriginal } from '../../services/game/aparencia'
import { PaginaAventura } from '../../components/map/aventura/PaginaAventura'
import { CENARIO_PAGINAS } from '../../data/mapas/cenarios'

/*
 * CRIADOR E GUARDA-ROUPA DO PERSONAGEM
 * O personagem 3D fica sempre visível (girar, aproximar, frente/lado/costas).
 * Nove categorias; cada opção mostra uma prévia no próprio personagem.
 * Nada é salvo até o jogador confirmar.
 */

type Tab = 'rosto' | 'cabelo' | 'cor' | 'barba' | 'cores' | ItemSlot
const TABS: { id: Tab; label: string }[] = [
  { id: 'rosto', label: 'Rosto' },
  { id: 'cabelo', label: 'Cabelo' },
  { id: 'cor', label: 'Cor do cabelo' },
  { id: 'barba', label: 'Barba' },
  { id: 'tunica', label: 'Túnica' },
  { id: 'manto', label: 'Manto' },
  { id: 'cinto', label: 'Cinto' },
  { id: 'calcado', label: 'Sandálias' },
  { id: 'acessorio', label: 'Acessórios' },
  { id: 'cores', label: 'Cores' },
]

const HAIR: { id: HairStyle; label: string }[] = [
  { id: 'curto', label: 'Curto' },
  { id: 'raspado', label: 'Bem curto' },
  { id: 'ondulado', label: 'Médio' },
  { id: 'longo', label: 'Longo' },
  { id: 'cacheado', label: 'Cacheado' },
  { id: 'coque', label: 'Preso' },
  { id: 'tranca', label: 'Trança' },
]
const FACES: { id: FaceStyle; label: string; help: string }[] = [
  { id: 'suave', label: 'Suave', help: 'Sobrancelhas naturais' },
  { id: 'marcante', label: 'Sobrancelhas marcantes', help: 'Olhar mais intenso' },
  { id: 'sardas', label: 'Sardas', help: 'Sardas no nariz e nas bochechas' },
]
const BODIES: { id: BodyBuild; label: string }[] = [
  { id: 'masculino', label: 'Masculino' },
  { id: 'feminino', label: 'Feminino' },
]
const BEARDS: { id: BeardStyle; label: string }[] = [
  { id: 'nenhuma', label: 'Sem barba' },
  { id: 'curta', label: 'Curta' },
  { id: 'cheia', label: 'Cheia' },
]

function DyePicker({ slot, draft, onChange }: { slot: 'tunica' | 'manto'; draft: CharacterAppearance; onChange: (v: number | undefined) => void }) {
  const cur = draft.dyes?.[slot]
  return (
    <fieldset className="field dye-field">
      <legend>Tingimento {slot === 'tunica' ? 'da túnica' : 'do manto'}</legend>
      <div className="swatches">
        <label className={`swatch swatch-original ${cur === undefined ? 'is-on' : ''}`} title="Cor original do item">
          <input type="radio" name={`dye-${slot}`} checked={cur === undefined} onChange={() => onChange(undefined)} />
          <span className="sr-only">Cor original</span>
        </label>
        {DYES.map((d, i) => (
          <label key={d.label} className={`swatch ${cur === i ? 'is-on' : ''}`} style={{ background: d.color, boxShadow: 'inset 0 3px 5px rgba(255,250,230,.55), inset 0 -4px 6px rgba(59,36,20,.4)' }} title={d.label}>
            <input type="radio" name={`dye-${slot}`} checked={cur === i} onChange={() => onChange(i)} />
            <span className="sr-only">{d.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Opção com prévia no próprio personagem (botão de rádio acessível). */
function Opcao({ name, label, checked, onChange, preview, portrait = true, rosto = false, help }: { name: string; label: string; checked: boolean; onChange: () => void; preview: CharacterAppearance; portrait?: boolean; rosto?: boolean; help?: string }) {
  return (
    <label className={`option-card ${checked ? 'is-on' : ''}`}>
      <input type="radio" name={name} checked={checked} onChange={onChange} aria-label={label} />
      <span className="option-preview"><Character appearance={preview} size={portrait ? 86 : 72} portrait={portrait} closeup={rosto} pose="still" /></span>
      <strong>{label}</strong>
      {help && <span className="small muted">{help}</span>}
      {checked && <span className="chip is-on" aria-hidden="true">Escolhido</span>}
    </label>
  )
}

export default function Wardrobe({ mode }: { mode: 'criar' | 'editar' }) {
  const { profile, progress, saveCharacter } = useGame()
  const navigate = useNavigate()
  const location = useLocation()
  const baseId = (location.state as { base?: string } | null)?.base ?? BASES[0].id
  const saved = profile?.character
  const [draft, setDraft] = useState<CharacterAppearance>(() => saved ?? newAppearance(baseId, profile?.nickname ?? ''))
  const [tab, setTab] = useState<Tab>('rosto')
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

  const toggleItem = (item: CharacterItem) => {
    if (!isItemUnlocked(item, progress)) return
    update(isEquipped(draft, item.id) ? unequipItem(draft, item.id) : equipItem(draft, item.id))
  }

  const confirmar = () => {
    if (draft.name.trim().length < 2) {
      setError('Dê um nome ao seu personagem (pelo menos 2 letras).')
      setTab('rosto')
      return
    }
    setError('')
    saveCharacter(draft)
    if (mode === 'criar') setCreated(true)
    else setStatus('Aparência salva. Ela já aparece em todas as telas do jogo.')
  }

  const cancelar = () => {
    if (mode === 'criar') navigate('/personagem')
    else {
      if (saved) setDraft(saved)
      navigate(-1)
    }
  }

  const padrao = () => {
    update(restaurarOriginal(draft))
    setStatus('Aparência original do personagem restaurada (ainda não salva).')
  }

  const semAcessorios = () => {
    update({ ...draft, equipped: { ...draft.equipped, acessorios: [] } })
    setStatus('Acessórios removidos (ainda não salvo).')
  }

  const items = ITEMS.filter((i) => i.slot === tab)
  const unlockedCount = ITEMS.filter((i) => isItemUnlocked(i, progress)).length
  const female = bodyOf(draft) === 'feminino'

  return (
    <PaginaAventura
      titulo={mode === 'criar' ? 'Personalizar' : 'Guarda-roupa'}
      subtitulo={mode === 'criar' ? 'Último passo antes da jornada' : 'Vestes e acessórios'}
      icone="tunica"
      cenario={mode === 'criar' ? CENARIO_PAGINAS.entrada : CENARIO_PAGINAS.guardaRoupa}
      voltar={mode === 'criar' ? { para: '/personagem', rotulo: 'Voltar à escolha do personagem' } : undefined}
    >
      <div className="wardrobe stack-lg">
        {mode === 'criar' && <StepBar current={4} />}
        <header className="page-header">
          <p className="eyebrow">{mode === 'criar' ? 'Personalização' : 'Guarda-roupa'}</p>
          <h1>{mode === 'criar' ? 'Personalize seu aventureiro' : 'Personalizar personagem'}</h1>
          <p className="page-header-lead">
            Vestimentas inspiradas nas roupas dos tempos bíblicos. {unlockedCount} de {ITEMS.length} itens desbloqueados; os
            demais são conquistados jogando.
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
            <ul className="equipped-list small" aria-label="Itens equipados">
              {[draft.equipped.tunica, draft.equipped.manto, draft.equipped.calcado, draft.equipped.cinto, ...draft.equipped.acessorios]
                .filter(Boolean)
                .map((id) => <li key={id}>{ITEMS.find((i) => i.id === id)?.name}</li>)}
            </ul>
          </div>

          <div className="panel wardrobe-panel">
            <div className="tabs wardrobe-tabs" role="tablist" aria-label="Categorias">
              {TABS.filter((t) => t.id !== 'barba' || !female).map((t) => (
                <button key={t.id} role="tab" id={`wt-${t.id}`} aria-selected={tab === t.id} aria-controls="wardrobe-tab" className={`tab ${tab === t.id ? 'is-on' : ''}`} onClick={() => setTab(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>

            <div id="wardrobe-tab" role="tabpanel" aria-labelledby={`wt-${tab}`} className="stack">
              {tab === 'rosto' && (
                <>
                  <div className="field">
                    <label htmlFor="char-name">Nome do personagem</label>
                    <input id="char-name" value={draft.name} maxLength={20} onChange={(e) => update({ ...draft, name: e.target.value })} placeholder="Ex.: Tobias, Lia, Ana..." />
                  </div>
                  <fieldset className="field">
                    <legend>Corpo</legend>
                    <div className="option-grid">
                      {BODIES.map((b) => (
                        <Opcao key={b.id} name="body" label={b.label} checked={bodyOf(draft) === b.id} portrait={false}
                          preview={{ ...draft, base: b.id, body: b.id, beard: b.id === 'feminino' ? 'nenhuma' : draft.beard }}
                          onChange={() => update({ ...draft, base: b.id, body: b.id, beard: b.id === 'feminino' ? 'nenhuma' : draft.beard })} />
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="field">
                    <legend>Tom de pele</legend>
                    <div className="swatches">
                      {SKIN_TONES.map((c, i) => (
                        <label key={c} className={`swatch ${draft.skin === i ? 'is-on' : ''}`} style={{ background: c }}>
                          <input type="radio" name="skin" checked={draft.skin === i} onChange={() => update({ ...draft, skin: i })} />
                          <span className="sr-only">Tom de pele {i + 1}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="field">
                    <legend>Rosto</legend>
                    <div className="option-grid">
                      {FACES.map((f) => (
                        <Opcao key={f.id} name="face" rosto label={f.label} checked={draft.face === f.id || (f.id === 'suave' && draft.face === 'barba')}
                          preview={{ ...draft, face: f.id, beard: beardOf(draft) }} onChange={() => update({ ...draft, face: f.id, beard: beardOf(draft) })} />
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="field">
                    <legend>Expressão</legend>
                    <div className="option-grid">
                      {EXPRESSOES.map((e) => (
                        <Opcao key={e.id} name="expressao" rosto label={e.label} checked={(draft.expressao ?? 'neutra') === e.id}
                          preview={definirExpressao(draft, e.id)} onChange={() => update(definirExpressao(draft, e.id))} />
                      ))}
                    </div>
                  </fieldset>
                </>
              )}

              {tab === 'cores' && (
                <>
                  <p className="small muted">As cores mudam na hora, no próprio personagem. Olhos, bordados e sobrancelhas mantêm a pintura original.</p>
                  {REGIOES_COR.map((r) => (
                    <SeletorDeCor key={r.id} label={r.label} paleta={r.paleta} valor={draft.cores?.[r.id]} onChange={(hex) => update(definirCor(draft, r.id, hex))} />
                  ))}
                </>
              )}

              {tab === 'cabelo' && (
                <fieldset className="field">
                  <legend>Estilo do cabelo</legend>
                  <div className="option-grid">
                    {HAIR.map((h) => (
                      <Opcao key={h.id} name="hair" label={h.label} checked={draft.hairStyle === h.id} preview={{ ...draft, hairStyle: h.id }} onChange={() => update({ ...draft, hairStyle: h.id })} />
                    ))}
                  </div>
                </fieldset>
              )}

              {tab === 'cor' && (
                <fieldset className="field">
                  <legend>Cor do cabelo</legend>
                  <div className="option-grid">
                    {HAIR_COLORS.map((c, i) => (
                      <label key={c} className={`option-card ${draft.hairColor === i ? 'is-on' : ''}`}>
                        <input type="radio" name="hairColor" checked={draft.hairColor === i} onChange={() => update({ ...draft, hairColor: i })} />
                        <span className="option-preview"><Character appearance={{ ...draft, hairColor: i }} size={86} portrait pose="still" /></span>
                        <strong><span className="color-dot" style={{ background: c }} aria-hidden="true" /> {HAIR_COLOR_LABEL[i]}</strong>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              {tab === 'barba' && !female && (
                <fieldset className="field">
                  <legend>Barba</legend>
                  <div className="option-grid">
                    {BEARDS.map((b) => (
                      <Opcao key={b.id} name="beard" rosto label={b.label} checked={beardOf(draft) === b.id} preview={{ ...draft, beard: b.id, face: draft.face === 'barba' ? 'suave' : draft.face }}
                        onChange={() => update({ ...draft, beard: b.id, face: draft.face === 'barba' ? 'suave' : draft.face })} />
                    ))}
                  </div>
                </fieldset>
              )}

              {(tab === 'tunica' || tab === 'manto' || tab === 'cinto' || tab === 'calcado' || tab === 'acessorio') && (
                <>
                  {(tab === 'tunica' || (tab === 'manto' && draft.equipped.manto)) && (
                    <DyePicker slot={tab} draft={draft} onChange={(v) => update({ ...draft, dyes: { ...draft.dyes, [tab]: v } })} />
                  )}
                  {(tab === 'manto' || tab === 'cinto') && (
                    <button type="button" className={`chip none-chip ${draft.equipped[tab] === null ? 'is-on' : ''}`} onClick={() => update({ ...draft, equipped: { ...draft.equipped, [tab]: null } })}>
                      Sem {tab === 'manto' ? 'manto' : 'cinto'}
                    </button>
                  )}
                  <ul className="item-grid">
                    {items.map((item) => {
                      const unlocked = isItemUnlocked(item, progress)
                      const on = isEquipped(draft, item.id)
                      const removable = item.slot !== 'tunica' && item.slot !== 'calcado'
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            className={`item-card ${on ? 'is-on' : ''} ${unlocked ? '' : 'is-locked'}`}
                            aria-pressed={on}
                            aria-disabled={!unlocked}
                            aria-label={`${item.name}${item.slot === 'acessorio' ? ` (${PLACE_LABEL[item.place]})` : ''}. ${unlocked ? (on ? (removable ? 'Equipado; toque para retirar.' : 'Equipado.') : 'Toque para equipar.') : `Bloqueado: ${requirementLabel(item.unlock)}.`}`}
                            onClick={() => toggleItem(item)}
                          >
                            <span className="item-preview">
                              <Character appearance={equipItem(draft, item.id)} size={82} pose="still" portrait={item.slot === 'acessorio' && (item.place === 'cabeca' || item.place === 'pescoco')} />
                              {!unlocked && <span className="item-lock"><Icon name="lock" size={18} /></span>}
                              {on && <span className="item-check"><Icon name="check" size={14} /></span>}
                            </span>
                            <strong>{item.name}</strong>
                            <span className="small muted">{unlocked ? item.description : requirementLabel(item.unlock)}</span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}
        <p className="small" role="status" aria-live="polite">{status}</p>
        <div className="row-actions wardrobe-actions">
          <button type="button" className="btn btn-ghost" onClick={cancelar}>Cancelar</button>
          <button type="button" className="btn btn-outline" disabled={draft.equipped.acessorios.length === 0} onClick={semAcessorios}>Remover acessórios</button>
          <button type="button" className="btn btn-outline" onClick={padrao}>Restaurar aparência original</button>
          {mode === 'editar' && (
            <button type="button" className="btn btn-outline" disabled={!profile.previousCharacter} onClick={() => profile.previousCharacter && update(profile.previousCharacter)}>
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
