import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { CharacterAppearance } from '../../types'
import { appearanceKey } from '../../data/character/look'
import { resolveQuality } from '../../character3d/quality'
import { useGame } from '../../state/GameContext'
import { Character } from '../character/Character'
import type { IconName } from '../Icon'
import { GameIcon } from '../GameIcon'
import type { AlvoAcampamento, CentralHandle } from '../../character3d/acampamento'
import { centralGuardada, centralPronta, chaveDaCentral, guardarCentral } from './cicloCentral'
import type { Pose3D } from '../../character3d/rig'

/*
 * Cena do acampamento: 3D (Three.js) quando o aparelho permite; caso contrário
 * (qualidade "2D" ou sem WebGL), um cenário ilustrado em camadas com o
 * personagem 2D. Os rótulos clicáveis são botões de verdade nos dois casos.
 * A cena 3D é PERSISTENTE (cicloCentral.ts): criada uma vez por sessão, pausada ao sair da
 * Central e retomada na volta, sem reconstruir o cenário nem recompilar os shaders.
 */

export interface RotuloAcampamento {
  id: AlvoAcampamento
  label: string
  detalhe?: string
  icon: IconName
  /** Número em destaque (ex.: baús prontos). */
  badge?: number
}

export interface CenaApi {
  gesto(p: Pose3D, s?: number): void
}

interface Props {
  appearance: CharacterAppearance
  elementos: string[]
  bauPronto: boolean
  rotulos: RotuloAcampamento[]
  onSelect(alvo: AlvoAcampamento): void
}

type Estado = 'carregando' | 'pronto' | '2d'

export const CenaAcampamento = forwardRef<CenaApi, Props>(function CenaAcampamento({ appearance, elementos, bauPronto, rotulos, onSelect }, ref) {
  const { settings } = useGame()
  const quality = resolveQuality(settings.graphics)
  const reduced = settings.reduceMotion || (typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  const chaveCena = chaveDaCentral(quality, reduced, elementos, bauPronto)
  // volta à Central com a cena guardada e pronta: aparece direto, sem "Montando o acampamento…"
  const [estado, setEstado] = useState<Estado>(() => (quality === '2d' ? '2d' : centralPronta(chaveCena) ? 'pronto' : 'carregando'))
  const palco = useRef<HTMLDivElement>(null)
  const handle = useRef<CentralHandle | null>(null)
  const els = useRef(new Map<AlvoAcampamento, HTMLElement>())
  const selecionar = useRef(onSelect)
  selecionar.current = onSelect
  const ultima = useRef(appearance)
  ultima.current = appearance

  useImperativeHandle(ref, () => ({ gesto: (p, s) => handle.current?.gesto(p, s) }), [])

  useEffect(() => {
    if (quality === '2d' || !palco.current) return
    let cancelado = false
    const el = palco.current
    const aoPronto = () => !cancelado && setEstado('pronto')
    const guardada = centralGuardada<CentralHandle>(chaveCena)
    if (guardada) {
      // a mesma cena da visita anterior: só volta à página com os rótulos e callbacks desta tela
      handle.current = guardada
      guardada.retomar(el, els.current, (a) => selecionar.current(a), aoPronto)
      guardada.setAppearance(ultima.current)
    } else {
      setEstado('carregando')
      import('../../character3d/acampamento')
        .then(({ createCamp }) => {
          if (cancelado) return
          const cena = createCamp(el, ultima.current, {
            quality,
            reduced,
            elementos,
            bauPronto,
            rotulos: els.current,
            onSelect: (a) => selecionar.current(a),
            onReady: aoPronto,
          })
          handle.current = cena
          guardarCentral(chaveCena, cena, el.querySelector('canvas'))
        })
        .catch((e) => {
          console.warn('Cena 3D do acampamento indisponível; usando o cenário 2D.', e)
          if (!cancelado) setEstado('2d')
        })
    }
    return () => {
      cancelado = true
      // sair da Central PAUSA a cena (não destrói): a volta é imediata e nada é recriado
      handle.current?.pausar()
      handle.current = null
    }
  }, [chaveCena]) // eslint-disable-line react-hooks/exhaustive-deps

  const chave = appearanceKey(appearance)
  useEffect(() => {
    handle.current?.setAppearance(appearance)
  }, [chave]) // eslint-disable-line react-hooks/exhaustive-deps

  const em2d = estado === '2d'
  // no 2D o personagem também é o protagonista: o desenho ocupa cerca de 40% da altura da cena
  const [tamanho2d] = useState(() => (typeof window === 'undefined' ? 260 : Math.round(Math.min(400, Math.max(190, (window.innerHeight - 64) * 0.37)))))
  return (
    <div className={`camp-scene ${em2d ? 'is-2d' : 'is-3d'} ${estado === 'carregando' ? 'is-loading' : ''} ${bauPronto ? 'has-chest' : ''}`}>
      {em2d ? (
        <div className="camp-paint" aria-hidden="true">
          <span className="camp-paint-sun" />
          <span className="camp-paint-clouds" />
          <span className="camp-paint-mountains" />
          <span className="camp-paint-ridge" />
          <span className="camp-paint-forest is-left" />
          <span className="camp-paint-forest is-right" />
          <span className="camp-paint-hills" />
          <span className="camp-paint-ground" />
          <span className="camp-paint-path" />
          <span className="camp-paint-rocks" />
          <span className="camp-paint-glow" />
          <span className="camp-paint-tent" />
          <span className="camp-paint-fire"><i /><i /><i /></span>
          <span className="camp-paint-table" />
          <span className="camp-paint-board" />
          <span className={`camp-paint-chest ${bauPronto ? 'is-open' : ''}`} />
          <span className="camp-paint-grass" />
          <span className="camp-paint-vignette" />
        </div>
      ) : (
        <div ref={palco} className="camp-canvas-host" />
      )}

      <div className="home-char camp-hero">
        {em2d ? (
          <Character appearance={appearance} size={tamanho2d} pose="idle" title={`${appearance.name}, seu personagem`} />
        ) : (
          <span className="character sr-only" role="img" aria-label={`${appearance.name}, seu personagem`} data-appearance={chave} />
        )}
      </div>

      <div className="camp-labels">
        {rotulos.map((r) => (
          <button
            key={r.id}
            type="button"
            ref={(el) => {
              if (el) els.current.set(r.id, el)
              else els.current.delete(r.id)
            }}
            className={`camp-label camp-label-${r.id}`}
            data-visivel={em2d ? 'sim' : 'nao'}
            onClick={() => onSelect(r.id)}
            aria-label={r.detalhe ? `${r.label}: ${r.detalhe}` : r.label}
          >
            <span className="camp-label-icon" aria-hidden="true"><GameIcon name={r.icon} size={26} /></span>
            <span className="camp-label-text">{r.label}</span>
            {r.badge ? <span className="camp-badge" aria-hidden="true">{r.badge}</span> : null}
          </button>
        ))}
      </div>

      {estado === 'carregando' && (
        <p className="camp-loading" role="status">
          <span className="camp-loading-fire" aria-hidden="true" /> Montando o acampamento…
        </p>
      )}
    </div>
  )
})
