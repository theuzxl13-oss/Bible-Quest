import type { CharacterAppearance } from '../../types'
import { appearanceKey, resolveLook } from '../../data/character/look'
import type { AccessoryItem, BeltItem, FootwearItem, MantleItem, TunicItem } from '../../data/character/items'

/*
 * RENDERIZADOR ÚNICO DO PERSONAGEM (composição por camadas)
 * Camadas, de trás para a frente: sombra → manto (costas) → cabelo (costas)
 * → pernas e calçado → túnica → cinto → manto (frente) → braços → acessório
 * de cintura → cabeça e rosto → cabelo → acessório de cabeça → colar →
 * acessório de mão. Trocar um item muda só a sua camada.
 */

export type CharacterPose = 'idle' | 'walk' | 'celebrate' | 'react' | 'wave' | 'still'

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v + amount * 255)))
  return `#${((ch((n >> 16) & 255) << 16) | (ch((n >> 8) & 255) << 8) | ch(n & 255)).toString(16).padStart(6, '0')}`
}

export interface CharacterProps {
  appearance: CharacterAppearance
  size?: number
  pose?: CharacterPose
  /** Só cabeça e ombros (retrato). */
  portrait?: boolean
  /** Só o rosto (miniaturas de rosto e expressão). */
  closeup?: boolean
  className?: string
  title?: string
}

/** Versão 2D (qualidade gráfica "2D" ou aparelhos sem WebGL). */
export function Character2D({ appearance: a, size = 120, pose = 'idle', portrait, closeup, className, title }: CharacterProps) {
  const look = resolveLook(a)
  const skin = look.skin
  const skinDark = shade(skin, -0.12)
  const hair = look.hair
  const tunic: TunicItem = look.tunic
  const mantle: MantleItem | undefined = look.mantle
  const foot: FootwearItem = look.foot
  const belt: BeltItem | undefined = look.belt
  const acc: AccessoryItem[] = look.accessories
  const hand = acc.find((x) => x.place === 'mao')
  const waist = acc.find((x) => x.place === 'cintura')
  const head = acc.find((x) => x.place === 'cabeca')
  const neck = acc.find((x) => x.place === 'pescoco')

  const cloth = tunic.color
  const clothDark = shade(cloth, -0.16)
  const hem = tunic.short ? 128 : 140
  const mDark = mantle ? shade(mantle.color, -0.14) : ''
  const hood = mantle?.style === 'capuz'
  const viewBox = closeup ? '31 20 58 58' : portrait ? '20 10 80 80' : '0 0 120 160'
  const height = portrait || closeup ? size : (size * 160) / 120
  const fio = tunic.trim ?? '#c9a24a'
  const iris = look.eyes ?? '#3a2415'

  return (
    <svg
      className={`character pose-${pose === 'wave' ? 'react' : pose} ${portrait || closeup ? 'is-portrait' : ''} ${className ?? ''}`}
      width={size}
      height={height}
      viewBox={viewBox}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      data-appearance={appearanceKey(a)}
      data-render="2d"
    >
      {!portrait && <ellipse cx="60" cy="152" rx="33" ry="5.5" fill="rgba(59,36,20,.34)" />}
      <g className="ch-body">
        {/* manto: costas */}
        {mantle && (mantle.style === 'manto' || mantle.style === 'longo' || hood) && (
          <path d={`M36 70 Q60 60 84 70 L${mantle.style === 'longo' ? 92 : 88} ${mantle.style === 'longo' ? 142 : 128} L${mantle.style === 'longo' ? 28 : 32} ${mantle.style === 'longo' ? 142 : 128} Z`} fill={mDark} />
        )}
        {hood && <path d="M34 54 Q60 14 86 54 L90 84 L30 84 Z" fill={mDark} />}
        {/* cabelo: costas */}
        {!hood && (a.hairStyle === 'longo' || a.hairStyle === 'ondulado') && (
          <path d={a.hairStyle === 'ondulado' ? 'M37 44 Q60 20 83 44 Q88 64 84 76 Q88 84 82 90 Q60 98 38 90 Q32 84 36 76 Q32 64 37 44 Z' : 'M38 44 Q60 20 82 44 L86 88 Q60 96 34 88 Z'} fill={hair} />
        )}
        {!hood && a.hairStyle === 'tranca' && (
          <g fill={hair}>
            {[-1, 1].map((lado) => (
              <g key={lado}>
                <circle cx={60 + lado * 19} cy="66" r="5.4" />
                <circle cx={60 + lado * 20.5} cy="75" r="4.9" />
                <circle cx={60 + lado * 21.5} cy="84" r="4.3" />
                <rect x={60 + lado * 21.5 - 4} y="87" width="8" height="5" rx="2" fill="#7e2f35" />
              </g>
            ))}
          </g>
        )}

        {/* pernas e calçado */}
        <g className="ch-legs">
          {[{ x: 47, cls: 'ch-leg-l' }, { x: 64, cls: 'ch-leg-r' }].map(({ x, cls }) => (
            <g key={cls} className={cls}>
              <rect x={x} y={hem - 8} width="9" height={152 - hem} rx="3" fill={skinDark} />
              {foot.style === 'botas' ? (
                <g>
                  <path d={`M${x - 2} 132 h13 v14 q0 5 -5 5 h-6 q-4 0 -4 -4 v-11 q0 -4 2 -4 Z`} fill={foot.color} />
                  <rect x={x - 3} y="130" width="15" height="6" rx="3" fill={shade(foot.color, 0.12)} />
                  <rect x={x - 3} y="148" width="16" height="4" rx="2" fill={shade(foot.color, -0.22)} />
                </g>
              ) : (
                <>
                  <rect x={x - 3} y="145" width="15" height="6" rx="3" fill={foot.color} />
                  <path d={`M${x} 147 L${x + 4.5} 142 L${x + 9} 147`} stroke={foot.color} strokeWidth="2" fill="none" />
                  {foot.style === 'tiras' && <path d={`M${x} 140 L${x + 9} 144 M${x + 9} 138 L${x} 142`} stroke={foot.color} strokeWidth="1.8" />}
                </>
              )}
            </g>
          ))}
        </g>

        {/* túnica */}
        <path className="ch-tunic" d={`M41 72 Q60 63 79 72 L92 ${hem} Q60 ${hem + 7} 28 ${hem} Z`} fill={cloth} />
        <path d={`M79 72 L92 ${hem} Q80 ${hem + 4} 72 ${hem + 3} L70 76 Z`} fill={clothDark} opacity=".35" />
        <path d={`M41 72 L28 ${hem} Q40 ${hem + 4} 48 ${hem + 3} L50 76 Z`} fill="#ffffff" opacity=".14" />
        {tunic.stripes && (
          <g stroke={tunic.stripes} strokeWidth="2.2" opacity=".8">
            <path d={`M50 74 L45 ${hem + 1}`} />
            <path d={`M70 74 L75 ${hem + 1}`} />
          </g>
        )}
        {!tunic.stripes && (
          <g stroke={fio} fill={fio} opacity=".92">
            <path d={`M60 82 L60 ${hem - 8}`} strokeWidth="1.4" fill="none" />
            {[92, 104, 116, 128].filter((y) => y < hem - 6).map((y) => (
              <path key={y} d={`M60 ${y - 5} L64 ${y} L60 ${y + 5} L56 ${y} Z`} stroke="none" />
            ))}
          </g>
        )}
        <path d={`M29 ${hem - 5} Q60 ${hem + 2} 91 ${hem - 5}`} stroke={fio} strokeWidth="3.5" fill="none" />
        <path d={`M30 ${hem - 10} Q60 ${hem - 3} 90 ${hem - 10}`} stroke={fio} strokeWidth="1.4" fill="none" opacity=".8" />
        <path d="M47 71 Q60 81 73 71" stroke={fio} strokeWidth="3" fill="none" />
        {/* colete de couro aberto, como no conceito (some quando há manto) */}
        {!mantle && (
          <g>
            <path d="M42 72 Q50 68 54 74 L52 104 L41 106 Q38 86 42 72 Z" fill="#8a6844" />
            <path d="M78 72 Q70 68 66 74 L68 104 L79 106 Q82 86 78 72 Z" fill="#8a6844" />
            <path d="M54 74 L52 104 M66 74 L68 104" stroke={fio} strokeWidth="1.6" fill="none" opacity=".85" />
          </g>
        )}

        {/* cinto */}
        {belt && belt.style === 'faixa' && <rect x="39" y="95" width="42" height="9" rx="3" fill={belt.color} />}
        {belt && belt.style === 'couro' && (
          <g>
            <rect x="40" y="97" width="40" height="5" rx="2.5" fill={belt.color} />
            {belt.buckle ? <rect x="56" y="95.5" width="8" height="8" rx="1.5" fill={belt.buckle} stroke={shade(belt.buckle, -0.3)} /> : <path d="M60 101 L57 110 M60 101 L63 109" stroke={belt.color} strokeWidth="2.2" strokeLinecap="round" />}
          </g>
        )}
        {belt && belt.style === 'corda' && (
          <g>
            <path d="M40 99 Q60 103 80 99" stroke={belt.color} strokeWidth="3" fill="none" strokeDasharray="3 1.5" />
            <path d="M62 101 L60 112 M62 101 L65 111" stroke={belt.color} strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {/* manto: frente */}
        {mantle && (mantle.style === 'manto' || hood) && (
          <>
            <path d="M40 74 Q36 104 34 126 L46 124 Q48 98 52 78 Z" fill={mantle.color} />
            <path d="M80 74 Q84 104 86 126 L74 124 Q72 98 68 78 Z" fill={mantle.color} />
          </>
        )}
        {mantle?.style === 'longo' && (
          <>
            <path d="M40 72 Q34 110 30 142 L46 140 Q48 100 53 76 Z" fill={mantle.color} />
            <path d="M80 72 Q86 110 90 142 L74 140 Q72 100 67 76 Z" fill={mantle.color} />
            {mantle.trim && <path d="M46 140 Q48 100 53 76 M74 140 Q72 100 67 76" stroke={mantle.trim} strokeWidth="2.5" fill="none" />}
          </>
        )}
        {mantle?.style === 'xale' && (
          <g>
            <path d="M38 72 Q60 92 82 72 L86 86 Q60 108 34 86 Z" fill={mantle.color} />
            {mantle.stripes && <path d="M36 82 Q60 101 84 82" stroke={mantle.stripes} strokeWidth="2.5" fill="none" />}
          </g>
        )}

        {/* braços */}
        <g className="ch-arm-l">
          <path d="M30 74 L43 72 L42 104 L29 106 Z" fill={mantle && mantle.style !== 'xale' ? mantle.color : clothDark} transform="rotate(7 36 78)" />
          <path d="M29.5 100 L42 98" stroke={fio} strokeWidth="2.4" transform="rotate(7 36 78)" />
          <circle cx="32" cy="112" r="5.6" fill={skin} />
        </g>
        <g className="ch-arm-r">
          <path d="M90 74 L77 72 L78 104 L91 106 Z" fill={mantle && mantle.style !== 'xale' ? mantle.color : clothDark} transform="rotate(-7 84 78)" />
          <path d="M90.5 100 L78 98" stroke={fio} strokeWidth="2.4" transform="rotate(-7 84 78)" />
          <circle cx="88" cy="112" r="5.6" fill={skin} />
        </g>

        {/* acessório de cintura */}
        {waist?.kind === 'bolsa' && (
          <g>
            <path d="M44 74 Q66 90 80 104" stroke="#5b3b22" strokeWidth="3.4" fill="none" />
            <rect x="73" y="101" width="18" height="16" rx="3.5" fill="#7a4a26" />
            <path d="M73 104.5 h18 v4 q-9 3.5 -18 0 Z" fill="#5b3b22" />
            <rect x="79.5" y="107" width="5" height="5" rx="1" fill="#c9a24a" />
          </g>
        )}
        {waist?.kind === 'odre' && (
          <g>
            <path d="M76 74 Q56 90 40 104" stroke="#6b4a2b" strokeWidth="3" fill="none" />
            <path d="M30 104 Q28 120 38 124 Q48 122 46 106 Q40 100 30 104 Z" fill="#8b5e34" />
            <rect x="35" y="99" width="6" height="6" rx="2" fill="#5b3b22" />
          </g>
        )}

        {/* pescoço, cabeça e rosto: cabeça maior e olhos expressivos, como no conceito */}
        <rect x="54" y="60" width="12" height="12" rx="4" fill={skinDark} />
        <circle cx="60" cy="47" r="21" fill={skin} />
        <circle cx="39.5" cy="50" r="4" fill={skinDark} />
        <circle cx="80.5" cy="50" r="4" fill={skinDark} />
        <ellipse cx="52" cy="49" rx="4.6" ry="5.4" fill="#fffaf2" />
        <ellipse cx="68" cy="49" rx="4.6" ry="5.4" fill="#fffaf2" />
        <circle cx="52" cy="49.6" r="3.1" fill={iris} />
        <circle cx="68" cy="49.6" r="3.1" fill={iris} />
        <circle cx="52" cy="49.8" r="1.5" fill="#1a100a" />
        <circle cx="68" cy="49.8" r="1.5" fill="#1a100a" />
        <circle cx="53.2" cy="48.2" r="1" fill="#fff" />
        <circle cx="69.2" cy="48.2" r="1" fill="#fff" />
        <path d="M47.5 46.5 Q52 43.5 56.5 46.5 M63.5 46.5 Q68 43.5 72.5 46.5" stroke="#2a1a10" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <path d="M47 41.5 Q52 39.5 56.5 41.5 M63.5 41.5 Q68 39.5 73 41.5" stroke={shade(hair, 0.05)} strokeWidth={a.face === 'marcante' ? 2.8 : 1.9} fill="none" strokeLinecap="round" />
        <path d="M60 52 Q61.5 55 59.5 56" stroke={skinDark} strokeWidth="1.3" fill="none" strokeLinecap="round" />
        {a.face === 'sardas' && <g fill={shade(skin, -0.25)} opacity=".75">{[[49, 55], [52, 57], [46, 57], [71, 55], [68, 57], [74, 57], [60, 56]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1" />)}</g>}
        {a.face !== 'barba' && (
          <>
            <circle cx="47" cy="57" r="3.8" fill="#e07a6a" opacity=".3" />
            <circle cx="73" cy="57" r="3.8" fill="#e07a6a" opacity=".3" />
          </>
        )}
        {look.beard !== 'nenhuma' ? (
          <>
            <path d="M41 52 Q42 70 60 72 Q78 70 79 52 Q73 63 60 63 Q47 63 41 52 Z" fill={hair} />
            <path d="M54 61 Q60 64.5 66 61" stroke="#6b3a2a" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </>
        ) : look.expressao === 'surpresa' ? (
          <ellipse className="ch-mouth" cx="60" cy="60" rx="3" ry="3.8" fill="#6b3a2a" />
        ) : look.expressao === 'alegria' ? (
          <path className="ch-mouth" d="M52 58 Q60 67 68 58 Q60 62 52 58 Z" fill="#7a3b2a" />
        ) : (
          <path className="ch-mouth" d={look.expressao === 'sorriso' ? 'M53 58 Q60 64 67 58' : 'M55 59 Q60 62.5 65 59'} stroke="#6b3a2a" strokeWidth="1.9" fill="none" strokeLinecap="round" />
        )}

        {/* cabelo: frente, com volume e mechas de luz */}
        {!hood && a.hairStyle === 'curto' && <path d="M39 47 Q39 24 60 24 Q81 24 81 47 Q74 35 60 35.5 Q46 35 39 47 Z" fill={hair} />}
        {!hood && (a.hairStyle === 'longo' || a.hairStyle === 'ondulado') && <path d="M38 52 Q37 24 60 24 Q83 24 82 52 Q76 35 60 35 Q44 35 38 52 Z" fill={hair} />}
        {!hood && a.hairStyle === 'cacheado' && (
          <g fill={hair}>{[[42, 41], [48, 31], [59, 27], [70, 30], [77, 38], [81, 47], [39, 48]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" />)}</g>
        )}
        {!hood && a.hairStyle === 'coque' && (
          <g fill={hair}>
            <path d="M39 47 Q40 25 60 25 Q80 25 81 47 Q73 36 60 36.5 Q47 36 39 47 Z" />
            <circle cx="60" cy="22" r="9" />
          </g>
        )}
        {!hood && a.hairStyle === 'tranca' && <path d="M39 48 Q40 25 60 25 Q80 25 81 48 Q75 36 61 36 Q47 37 39 48 Z" fill={hair} />}
        {!hood && a.hairStyle === 'raspado' && <path d="M42 41 Q48 29 60 29 Q72 29 78 41" stroke={hair} strokeWidth="3.5" fill="none" opacity=".55" />}
        {!hood && a.hairStyle !== 'raspado' && (
          <path d="M45 33 Q54 27 66 28" stroke={shade(hair, 0.3)} strokeWidth="3" fill="none" strokeLinecap="round" opacity=".55" />
        )}
        {/* faixa tecida vinho com fio dourado, como no conceito */}
        {!hood && !head && a.hairStyle !== 'raspado' && (
          <g>
            <path d="M40.5 42 Q60 30 79.5 42 L78 36.5 Q60 25.5 42 36.5 Z" fill="#7e2f35" />
            <path d="M41.5 40.5 Q60 29.5 78.5 40.5" stroke="#e2bf6e" strokeWidth="1.3" fill="none" strokeDasharray="3 2" />
          </g>
        )}
        {hood && <path d="M37 53 Q37 20 60 20 Q83 20 83 53 Q77 29 60 29 Q43 29 37 53 Z" fill={mantle!.color} />}

        {/* acessório de cabeça */}
        {head?.kind === 'lenco' && !hood && (
          <g>
            <path d="M38 46 Q39 22 60 22 Q81 22 82 46 Q73 34 60 34 Q47 34 38 46 Z" fill={head.color ?? '#d9c7a0'} />
            <path d="M39.5 41 Q60 30 80.5 41" stroke={shade(head.color ?? '#d9c7a0', -0.2)} strokeWidth="2" fill="none" />
            <path d="M80 42 Q86 56 82 66" stroke={head.color ?? '#d9c7a0'} strokeWidth="5" fill="none" strokeLinecap="round" />
          </g>
        )}
        {head?.kind === 'louros' && (
          <g fill="#6f8f4e">
            {[-1, 1].map((side) => [0, 1, 2, 3].map((i) => <ellipse key={`${side}${i}`} cx={60 + side * (8 + i * 5)} cy={30 + i * 3.5} rx="4" ry="2" transform={`rotate(${side * (20 + i * 12)} ${60 + side * (8 + i * 5)} ${30 + i * 3.5})`} />))}
          </g>
        )}
        {neck?.kind === 'colar' && (
          <g>
            <path d="M50 70 Q60 80 70 70" stroke="#6b4a2b" strokeWidth="1" fill="none" />
            {[52, 56, 60, 64, 68].map((x, i) => <circle key={x} cx={x} cy={i === 2 ? 76.5 : i % 4 === 0 ? 72 : 74.5} r="2" fill={i % 2 ? '#3e7c8c' : '#b9772f'} />)}
          </g>
        )}

        {/* acessório de mão */}
        <g className="ch-hand-item">
          {hand?.kind === 'cajado' && (
            <g>
              <path d="M92 150 L92 52 Q92 40 100 40 Q106 40 106 48" stroke="#6b4423" strokeWidth="4" fill="none" strokeLinecap="round" />
              <circle cx="87" cy="111" r="5.2" fill={skin} />
            </g>
          )}
          {hand?.kind === 'pergaminho' && (
            <g>
              <rect x="81" y="100" width="7" height="22" rx="3" fill="#efe3c4" transform="rotate(-20 84 111)" />
              <rect x="80" y="98" width="9" height="4" rx="2" fill="#b38a3e" transform="rotate(-20 84 111)" />
              <circle cx="87" cy="111" r="5.2" fill={skin} />
            </g>
          )}
          {hand?.kind === 'lamparina' && (
            <g>
              <path d="M80 118 Q87 124 98 116 L96 114 Q88 118 82 114 Z" fill="#b38a3e" />
              <path className="ch-flame" d="M97 113 Q95 107 98 103 Q101 108 99 113 Z" fill="#ffcf6b" />
              <circle cx="87" cy="111" r="5.2" fill={skin} />
            </g>
          )}
          {hand?.kind === 'cesto' && (
            <g>
              <path d="M80 116 L98 116 L95 130 L83 130 Z" fill="#b38a3e" />
              <path d="M81 120 H97 M82 125 H96" stroke="#7a5230" strokeWidth="1.2" />
              <path d="M83 116 Q89 104 95 116" stroke="#7a5230" strokeWidth="2" fill="none" />
              <circle cx="87" cy="111" r="5.2" fill={skin} />
            </g>
          )}
        </g>
      </g>
    </svg>
  )
}
