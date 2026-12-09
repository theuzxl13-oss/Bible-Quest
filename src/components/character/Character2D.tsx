import type { CharacterAppearance } from '../../types'
import { appearanceKey, resolveLook } from '../../data/character/look'
import type { AccessoryItem, BeltItem, FootwearItem, MantleItem, TunicItem } from '../../data/character/items'

/*
 * PERSONAGEM 2D (qualidade "2D" e reserva sem WebGL), no mesmo acabamento
 * da imagem-conceito da Central: proporções chibi (cabeça grande), olhos
 * grandes e vivos com brilho, bochechas, cabelo volumoso (tranças na frente
 * dos ombros), faixa tecida vinho, túnica bordada, colete de couro aberto,
 * bolsa transversal e botas/sandálias. Composição por camadas, de trás para
 * a frente: sombra → manto (costas) → cabelo (costas) → pernas → túnica →
 * colete → cinto → manto (frente) → braços → tranças → acessório de cintura
 * → cabeça e rosto → cabelo → faixa/acessório de cabeça → colar → mão.
 * Pele, rosto, cabelo, barba, corpo, expressão, itens equipados e cores
 * (incl. a cor livre "faixa e cinto" na faixa) vêm de resolveLook/aparência.
 * Os pivôs das poses (ombros 36/84,78; pernas 51/68,120) ficam onde o CSS
 * das animações espera.
 */

export type CharacterPose = 'idle' | 'walk' | 'celebrate' | 'react' | 'wave' | 'still'

/** Mesmo acabamento do 3D: cor muito saturada vira tom empoeirado (roxo → lilás). */
function tomSuave(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return hex
  const d = max - min
  const sat = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  if (sat <= 0.42) return hex
  const h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) / 6 : max === g ? ((b - r) / d + 2) / 6 : ((r - g) / d + 4) / 6
  const s2 = 0.4 + (sat - 0.42) * 0.4
  const l2 = Math.min(0.72, l + Math.min(0.16, (sat - 0.42) * 0.38) * (l < 0.62 ? 1 : 0.3))
  const c = (1 - Math.abs(2 * l2 - 1)) * s2
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1))
  const m = l2 - c / 2
  const rgb = h < 1 / 6 ? [c, x, 0] : h < 2 / 6 ? [x, c, 0] : h < 3 / 6 ? [0, c, x] : h < 4 / 6 ? [0, x, c] : h < 5 / 6 ? [x, 0, c] : [c, 0, x]
  return `#${rgb.map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('')}`
}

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
  const skinDark = shade(skin, -0.13)
  const hair = look.hair
  const hairDark = shade(hair, -0.13)
  const hairLight = shade(hair, 0.24)
  const tunic: TunicItem = look.tunic
  const mantle: MantleItem | undefined = look.mantle
  const foot: FootwearItem = look.foot
  const belt: BeltItem | undefined = look.belt
  const acc: AccessoryItem[] = look.accessories
  const hand = acc.find((x) => x.place === 'mao')
  const waist = acc.find((x) => x.place === 'cintura')
  const head = acc.find((x) => x.place === 'cabeca')
  const neck = acc.find((x) => x.place === 'pescoco')

  const fem = look.body === 'feminino'
  const cloth = tomSuave(tunic.color)
  const clothDark = shade(cloth, -0.17)
  const clothLine = shade(cloth, -0.28)
  const hem = tunic.short ? 126 : 138
  const hemHalf = fem ? 34 : 32
  const ombro = fem ? 19 : 21
  const mantleColor = mantle ? tomSuave(mantle.color) : ''
  const mDark = mantle ? shade(mantleColor, -0.15) : ''
  const hood = mantle?.style === 'capuz'
  // retrato/closeup bem fechados no rosto: a miniatura continua legível
  const viewBox = closeup ? '26 10 68 68' : portrait ? '20 2 80 80' : '0 0 120 160'
  const height = portrait || closeup ? size : (size * 160) / 120
  const fio = tunic.trim ?? '#c9a24a'
  const iris = look.eyes ?? '#3a2415'
  const faixa = a.cores?.faixa ?? '#7e2f35'
  const couro = '#7a4a26'
  const couroEscuro = '#5b3b22'
  const colete = '#b08d5f'
  const coleteEscuro = '#7d5f3a'
  const surpresa = look.expressao === 'surpresa'
  const sobrancelhaY = surpresa ? -2.5 : 0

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
      {!portrait && !closeup && <ellipse cx="60" cy="153" rx="36" ry="6" fill="rgba(59,36,20,.34)" />}
      <g className="ch-body">
        {/* manto: costas */}
        {mantle && (mantle.style === 'manto' || mantle.style === 'longo' || hood) && (
          <path
            d={`M34 74 Q60 62 86 74 L92 ${mantle.style === 'longo' ? 146 : 134} Q60 ${mantle.style === 'longo' ? 152 : 141} 28 ${mantle.style === 'longo' ? 146 : 134} Z`}
            fill={mDark}
            stroke={shade(mantleColor, -0.3)}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        )}
        {hood && <path d="M31 60 Q30 13 60 12 Q90 13 89 60 L93 88 L27 88 Z" fill={mDark} />}
        {/* cabelo: costas, volumoso */}
        {!hood && (a.hairStyle === 'longo' || a.hairStyle === 'ondulado') && (
          <path
            d={
              a.hairStyle === 'ondulado'
                ? 'M32 46 Q32 17 60 16 Q88 17 88 46 Q92 62 86 72 Q92 84 84 96 Q76 87 71 96 Q64 87 60 97 Q55 87 48 96 Q43 87 36 96 Q28 84 34 72 Q28 62 32 46 Z'
                : 'M32 46 Q33 17 60 16 Q87 17 88 46 Q90 76 84 97 Q76 88 71 97 Q64 88 60 98 Q55 88 48 97 Q43 88 36 97 Q30 76 32 46 Z'
            }
            fill={hair}
            stroke={hairDark}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        )}
        {!hood && a.hairStyle === 'cacheado' && (
          <g fill={hair}>
            <circle cx="35" cy="52" r="9" />
            <circle cx="85" cy="52" r="9" />
            <circle cx="38" cy="66" r="7.5" />
            <circle cx="82" cy="66" r="7.5" />
          </g>
        )}

        {/* pernas */}
        <g className="ch-legs">
          {[{ x: 47, cls: 'ch-leg-l' }, { x: 63, cls: 'ch-leg-r' }].map(({ x, cls }) => (
            <g key={cls} className={cls}>
              <rect x={x} y={hem - 12} width="10" height={150 - hem} rx="4" fill={skin} />
              <rect x={x + 6} y={hem - 12} width="4" height={150 - hem} rx="2" fill={skinDark} opacity=".3" />
            </g>
          ))}
        </g>

        {/* túnica em A, com bordado central e barra bordada */}
        <path
          className="ch-tunic"
          d={`M${60 - ombro} 72 Q60 64 ${60 + ombro} 72 L${60 + hemHalf} ${hem} Q60 ${hem + 8} ${60 - hemHalf} ${hem} Z`}
          fill={cloth}
          stroke={clothLine}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d={`M${60 + ombro} 72 L${60 + hemHalf} ${hem} Q${60 + hemHalf - 12} ${hem + 4} ${60 + hemHalf - 20} ${hem + 3} L70 76 Z`} fill={clothDark} opacity=".3" />
        <path d={`M${60 - ombro} 72 L${60 - hemHalf} ${hem} Q${60 - hemHalf + 12} ${hem + 4} ${60 - hemHalf + 20} ${hem + 3} L50 76 Z`} fill="#ffffff" opacity=".15" />
        <path d={`M47 92 Q44 ${hem - 18} 42 ${hem - 4} M73 92 Q76 ${hem - 18} 78 ${hem - 4}`} stroke={clothLine} strokeWidth="1.4" fill="none" opacity=".35" strokeLinecap="round" />
        {tunic.stripes && (
          <g stroke={tunic.stripes} strokeWidth="3" opacity=".85">
            <path d={`M49 73 L43 ${hem + 1}`} />
            <path d={`M71 73 L77 ${hem + 1}`} />
          </g>
        )}
        {!tunic.stripes && (
          <g>
            <path d="M48 69 L60 84 L72 69" stroke={fio} strokeWidth="2.6" fill="none" strokeLinejoin="round" />
            <path d="M51 69 L60 80 L69 69" stroke={fio} strokeWidth="1.2" fill="none" opacity=".8" />
            <path d={`M60 86 L60 ${hem - 13}`} stroke={fio} strokeWidth="1.6" fill="none" />
            {[96, 108, 120].filter((y) => y < hem - 14).map((y) => (
              <g key={y} fill={fio}>
                <ellipse cx="55.5" cy={y} rx="4.4" ry="2.1" transform={`rotate(-38 55.5 ${y})`} />
                <ellipse cx="64.5" cy={y} rx="4.4" ry="2.1" transform={`rotate(38 64.5 ${y})`} />
                <path d={`M60 ${y - 6} L63.5 ${y - 2} L60 ${y + 2} L56.5 ${y - 2} Z`} />
              </g>
            ))}
          </g>
        )}
        <path d={`M${60 - hemHalf + 2} ${hem - 5} Q60 ${hem + 3} ${60 + hemHalf - 2} ${hem - 5}`} stroke={fio} strokeWidth="3.6" fill="none" />
        <path d={`M${60 - hemHalf + 4} ${hem - 11} Q60 ${hem - 3} ${60 + hemHalf - 4} ${hem - 11}`} stroke={fio} strokeWidth="1.3" fill="none" opacity=".85" />
        <g fill={fio}>
          {[-22, -11, 0, 11, 22].map((dx) => (
            <path key={dx} d={`M${60 + dx} ${hem - 10.5} L${63 + dx} ${hem - 7.5} L${60 + dx} ${hem - 4.5} L${57 + dx} ${hem - 7.5} Z`} opacity=".9" />
          ))}
        </g>

        {/* colete de couro aberto com borda bordada, como no conceito (some quando há manto) */}
        {!mantle && (
          <g strokeLinejoin="round">
            <path d="M40 70 Q49 65 56 72 L54 110 Q44 113 37 107 Q36 84 40 70 Z" fill={colete} stroke={coleteEscuro} strokeWidth="1.3" />
            <path d="M80 70 Q71 65 64 72 L66 110 Q76 113 83 107 Q84 84 80 70 Z" fill={colete} stroke={coleteEscuro} strokeWidth="1.3" />
            <path d="M56 72 L54 110 M64 72 L66 110" stroke={fio} strokeWidth="1.8" fill="none" />
            <path d="M53 75 L51.5 107 M67 75 L68.5 107" stroke="#e2bf6e" strokeWidth="1.1" strokeDasharray="3 2.4" fill="none" opacity=".9" />
            <path d="M40 104 Q46 108 52 106 M80 104 Q74 108 68 106" stroke={coleteEscuro} strokeWidth="1.6" fill="none" opacity=".7" />
          </g>
        )}

        {/* cinto */}
        {belt && belt.style === 'faixa' && (
          <g>
            <rect x="41" y="99.5" width="38" height="9" rx="4" fill={belt.color} stroke={shade(belt.color, -0.28)} strokeWidth="1.1" />
            <path d="M44 102.5 H76 M44 105.5 H76" stroke={shade(belt.color, 0.22)} strokeWidth="1.1" opacity=".8" />
          </g>
        )}
        {belt && belt.style === 'couro' && (
          <g>
            <rect x="39" y="101" width="42" height="6" rx="3" fill={belt.color} stroke={shade(belt.color, -0.28)} strokeWidth="1" />
            {belt.buckle ? (
              <rect x="55.5" y="99.5" width="9" height="9" rx="2" fill={belt.buckle} stroke={shade(belt.buckle, -0.32)} strokeWidth="1.2" />
            ) : (
              <path d="M60 106 L56.5 115 M60 106 L63.5 114" stroke={belt.color} strokeWidth="2.6" strokeLinecap="round" />
            )}
          </g>
        )}
        {belt && belt.style === 'corda' && (
          <g>
            <path d="M39 103 Q60 108 81 103" stroke={belt.color} strokeWidth="3.6" fill="none" strokeDasharray="3.4 1.6" strokeLinecap="round" />
            <path d="M62 106 L59.5 117 M62 106 L65.5 116" stroke={belt.color} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        )}

        {/* manto: frente */}
        {mantle && (mantle.style === 'manto' || hood) && (
          <g stroke={shade(mantleColor, -0.28)} strokeWidth="1.2" strokeLinejoin="round">
            <path d="M40 73 Q35 104 33 130 L47 128 Q49 99 53 77 Z" fill={mantleColor} />
            <path d="M80 73 Q85 104 87 130 L73 128 Q71 99 67 77 Z" fill={mantleColor} />
          </g>
        )}
        {mantle?.style === 'longo' && (
          <g strokeLinejoin="round">
            <path d="M40 72 Q33 112 29 144 L47 142 Q49 100 54 76 Z" fill={mantleColor} stroke={shade(mantleColor, -0.28)} strokeWidth="1.2" />
            <path d="M80 72 Q87 112 91 144 L73 142 Q71 100 66 76 Z" fill={mantleColor} stroke={shade(mantleColor, -0.28)} strokeWidth="1.2" />
            {mantle.trim && <path d="M47 142 Q49 100 54 76 M73 142 Q71 100 66 76" stroke={mantle.trim} strokeWidth="2.6" fill="none" />}
          </g>
        )}
        {mantle?.style === 'xale' && (
          <g>
            <path d="M37 71 Q60 93 83 71 L87 87 Q60 110 33 87 Z" fill={mantleColor} stroke={shade(mantleColor, -0.28)} strokeWidth="1.2" strokeLinejoin="round" />
            {mantle.stripes && <path d="M35 82 Q60 102 85 82" stroke={mantle.stripes} strokeWidth="2.8" fill="none" />}
            <path d="M38 90 L36 98 M46 96 L45 104 M74 96 L75 104 M82 90 L84 98" stroke={mantleColor} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}

        {/* calçado (sobre a barra, para a bota aparecer inteira) */}
        {[{ x: 47, cls: 'ch-leg-l' }, { x: 63, cls: 'ch-leg-r' }].map(({ x, cls }) => {
          const cx = x + 5
          return (
            <g key={cls} className={cls}>
              {foot.style === 'botas' ? (
                <g strokeLinejoin="round">
                  <path
                    d={`M${cx - 6.5} 136 h13 v9 q6 .8 6 4.2 q0 3.8 -4.5 3.8 h-13 q-4 0 -4 -4 Z`}
                    fill={foot.color}
                    stroke={shade(foot.color, -0.3)}
                    strokeWidth="1.3"
                  />
                  <rect x={cx - 7.5} y="133.5" width="15" height="6.5" rx="3.2" fill={shade(foot.color, 0.14)} stroke={shade(foot.color, -0.28)} strokeWidth="1.1" />
                  <path d={`M${cx - 4} 143 h8`} stroke={shade(foot.color, 0.3)} strokeWidth="1.2" strokeDasharray="2.6 2" />
                  <rect x={cx - 8} y="149.5" width="18.5" height="4" rx="2" fill={shade(foot.color, -0.24)} />
                </g>
              ) : (
                <g>
                  <ellipse cx={cx + 1} cy="147.5" rx="10" ry="4.6" fill={skin} />
                  <rect x={cx - 9.5} y="149" width="21" height="4.2" rx="2.1" fill={foot.color} stroke={shade(foot.color, -0.28)} strokeWidth=".9" />
                  <path d={`M${cx - 5} 148 L${cx} 141 L${cx + 6} 148`} stroke={foot.color} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  {foot.style === 'tiras' && (
                    <path d={`M${cx - 4} 143 L${cx + 5} 138 M${cx + 5} 142 L${cx - 4} 137 M${cx - 4.5} 136.5 h10`} stroke={foot.color} strokeWidth="2.1" strokeLinecap="round" />
                  )}
                </g>
              )}
            </g>
          )
        })}

        {/* braços: manga larga 3/4 bordada, antebraço e mão */}
        <g className="ch-arm-l">
          <path d="M45 71 L32 77 L27 101 Q35 107 42 104 L45 88 Z" fill={mantle && mantle.style !== 'xale' ? mantleColor : clothDark} stroke={mantle && mantle.style !== 'xale' ? shade(mantleColor, -0.28) : clothLine} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M28.5 97.5 Q35 103 41.5 100.5" stroke={fio} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M29 105 L25.5 115 Q29 119 33 115 L35 107 Z" fill={skin} />
          <g fill={skin} stroke={skinDark} strokeWidth=".7">
            <path d="M23.5 116 Q22.8 124 25.2 124.6 Q27.2 124.8 27.4 119 L27.6 115 Z" />
            <path d="M27.4 117 Q27 126 29.6 126.4 Q31.8 126.4 31.8 119.5 L31.6 115.5 Z" />
            <path d="M31.6 116.5 Q31.8 124.5 34 124.2 Q36 123.8 35.4 117 L34.6 114.5 Z" />
            <path d="M34.8 113 Q37.6 114.5 37 117.5 Q36.4 119.8 34.4 118.4 Z" />
          </g>
        </g>
        <g className="ch-arm-r">
          <path d="M75 71 L88 77 L93 101 Q85 107 78 104 L75 88 Z" fill={mantle && mantle.style !== 'xale' ? mantleColor : clothDark} stroke={mantle && mantle.style !== 'xale' ? shade(mantleColor, -0.28) : clothLine} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M91.5 97.5 Q85 103 78.5 100.5" stroke={fio} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M91 105 L94.5 115 Q91 119 87 115 L85 107 Z" fill={skin} />
          <g fill={skin} stroke={skinDark} strokeWidth=".7">
            <path d="M96.5 116 Q97.2 124 94.8 124.6 Q92.8 124.8 92.6 119 L92.4 115 Z" />
            <path d="M92.6 117 Q93 126 90.4 126.4 Q88.2 126.4 88.2 119.5 L88.4 115.5 Z" />
            <path d="M88.4 116.5 Q88.2 124.5 86 124.2 Q84 123.8 84.6 117 L85.4 114.5 Z" />
            <path d="M85.2 113 Q82.4 114.5 83 117.5 Q83.6 119.8 85.6 118.4 Z" />
          </g>
        </g>

        {/* tranças na frente dos ombros, como no conceito */}
        {!hood && a.hairStyle === 'tranca' && (
          <g>
            {[-1, 1].map((lado) => {
              const cx = 60 + lado * 22
              return (
                <g key={lado}>
                  {[69, 78, 87, 96].map((cy, i) => (
                    <g key={cy}>
                      <ellipse cx={cx + (i % 2 ? lado * 1.3 : -lado * 1.3)} cy={cy} rx="5.7" ry="6.5" fill={hair} stroke={hairDark} strokeWidth=".9" transform={`rotate(${lado * (i % 2 ? 20 : -20)} ${cx} ${cy})`} />
                      <path d={`M${cx - 3.4} ${cy - 3.4} Q${cx} ${cy - .4} ${cx + 3.4} ${cy - 3.4}`} stroke={hairLight} strokeWidth="1.3" fill="none" opacity=".6" strokeLinecap="round" />
                      <path d={`M${cx - 3.2} ${cy + 3.6} Q${cx} ${cy + 1.2} ${cx + 3.2} ${cy + 3.6}`} stroke={hairDark} strokeWidth="1.1" fill="none" opacity=".55" strokeLinecap="round" />
                    </g>
                  ))}
                  <rect x={cx - 4} y="100.5" width="8" height="5" rx="2.4" fill={faixa} stroke={shade(faixa, -0.28)} strokeWidth=".9" />
                  <path d={`M${cx - 3} 105.5 L${cx} 112 L${cx + 3} 105.5 Z`} fill={hair} />
                </g>
              )
            })}
          </g>
        )}

        {/* acessório de cintura: bolsa transversal (alça do ombro oposto) ou odre */}
        {waist?.kind === 'bolsa' && (
          <g strokeLinejoin="round">
            <path d="M79 72 Q60 93 42 107" stroke={couroEscuro} strokeWidth="4.4" fill="none" strokeLinecap="round" />
            <path d="M79 72 Q60 93 42 107" stroke="#c9a24a" strokeWidth="1.1" strokeDasharray="3 2.6" fill="none" opacity=".85" />
            <rect x="30.5" y="105" width="17" height="20" rx="4" fill={couro} stroke={couroEscuro} strokeWidth="1.4" />
            <path d="M30.5 110 h17 v4 q-8.5 4 -17 0 Z" fill={couroEscuro} />
            <rect x="36" y="113" width="5.5" height="5.5" rx="1.4" fill="#c9a24a" stroke="#8a6420" strokeWidth=".9" />
            <path d="M32 120.5 h14" stroke="#c9a24a" strokeWidth="1.1" strokeDasharray="3 2.4" opacity=".8" />
          </g>
        )}
        {waist?.kind === 'odre' && (
          <g strokeLinejoin="round">
            <path d="M41 72 Q60 93 78 107" stroke={couroEscuro} strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M70 106 Q66 124 79 128 Q93 126 90 108 Q80 101 70 106 Z" fill="#8b5e34" stroke={couroEscuro} strokeWidth="1.3" />
            <rect x="76" y="100" width="7" height="7" rx="2.4" fill={couroEscuro} />
            <path d="M72 116 Q80 120 88 116" stroke={couroEscuro} strokeWidth="1.4" fill="none" opacity=".7" />
          </g>
        )}

        {/* pescoço, cabeça grande e rosto */}
        <rect x="53" y="62" width="14" height="14" rx="5" fill={skinDark} />
        <ellipse cx="34.5" cy="50" rx="4.6" ry="6" fill={skin} stroke={skinDark} strokeWidth=".9" />
        <ellipse cx="85.5" cy="50" rx="4.6" ry="6" fill={skin} stroke={skinDark} strokeWidth=".9" />
        <path
          d="M34 43 Q34 19 60 18.5 Q86 19 86 43 Q86 62 73 69.5 Q60 75 47 69.5 Q34 62 34 43 Z"
          fill={skin}
          stroke={skinDark}
          strokeWidth="1"
          strokeLinejoin="round"
        />
        {/* olhos grandes e vivos */}
        {[49.5, 70.5].map((cx) => (
          <g key={cx}>
            <ellipse cx={cx} cy="48.5" rx="6.3" ry="7.4" fill="#fffaf2" />
            <circle cx={cx} cy="49.2" r="4.7" fill={shade(iris, -0.18)} />
            <circle cx={cx} cy="49.2" r="4.15" fill={iris} />
            <circle cx={cx} cy="49.2" r="2.9" fill={shade(iris, 0.16)} opacity=".8" />
            <circle cx={cx} cy="49.4" r="2.1" fill="#1a100a" />
            <circle cx={cx + 1.7} cy="46.7" r="1.6" fill="#fff" />
            <circle cx={cx - 1.9} cy="51.8" r=".85" fill="#fff" opacity=".9" />
            <path d={`M${cx - 5.4} 43.6 Q${cx} 41.2 ${cx + 5.4} 43.6 L${cx + 5.4} 45.4 Q${cx} 43.2 ${cx - 5.4} 45.4 Z`} fill="rgba(36,22,16,.16)" />
            <path d={`M${cx - 6.2} 46.2 Q${cx} 40.6 ${cx + 6.2} 46.2`} stroke="#241610" strokeWidth={fem ? 2.7 : 2.3} fill="none" strokeLinecap="round" />
            <path d={`M${cx - 4.5} 54.4 Q${cx} 56.4 ${cx + 4.5} 54.4`} stroke={skinDark} strokeWidth="1" fill="none" opacity=".65" strokeLinecap="round" />
          </g>
        ))}
        <path
          d={`M42.5 ${38.6 + sobrancelhaY} Q49.5 ${35.4 + sobrancelhaY} 56.5 ${38.6 + sobrancelhaY} M63.5 ${38.6 + sobrancelhaY} Q70.5 ${35.4 + sobrancelhaY} 77.5 ${38.6 + sobrancelhaY}`}
          stroke={hairDark}
          strokeWidth={a.face === 'marcante' ? 3.6 : 2.9}
          fill="none"
          strokeLinecap="round"
        />
        <path d="M60 53 Q62.2 57 59.4 58.6" stroke={skinDark} strokeWidth="1.5" fill="none" strokeLinecap="round" />
        {/* bochechas */}
        <ellipse cx="42.5" cy="58" rx="6.4" ry="4" fill="#e07a6a" opacity={look.beard === 'cheia' ? '.12' : '.3'} />
        <ellipse cx="77.5" cy="58" rx="6.4" ry="4" fill="#e07a6a" opacity={look.beard === 'cheia' ? '.12' : '.2'} />
        <ellipse cx="42.5" cy="58" rx="3.8" ry="2.3" fill="#e88a72" opacity={look.beard === 'cheia' ? '.14' : '.24'} />
        <ellipse cx="77.5" cy="58" rx="3.8" ry="2.3" fill="#e88a72" opacity={look.beard === 'cheia' ? '.14' : '.24'} />
        {a.face === 'sardas' && (
          <g fill={shade(skin, -0.28)} opacity=".55">
            {[[45, 55.5], [48.5, 57.5], [42, 57.5], [46.5, 59], [75, 55.5], [71.5, 57.5], [78, 57.5], [73.5, 59], [57, 56.5], [60, 57.3], [63, 56.5], [58.5, 55.2], [61.5, 55.2]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r=".72" />
            ))}
          </g>
        )}
        {look.beard !== 'nenhuma' ? (
          <>
            {look.beard === 'cheia' ? (
              <g>
                <path d="M36 48 Q34 79 48 89 Q60 95 72 89 Q86 79 84 48 Q79 65 68 67.5 Q60 69.5 52 67.5 Q41 65 36 48 Z" fill={hair} stroke={hairDark} strokeWidth="1.1" strokeLinejoin="round" />
                <path d="M46 74 Q48 84 54 89 M74 74 Q72 84 66 89 M60 78 L60 91" stroke={hairLight} strokeWidth="1.5" fill="none" opacity=".5" strokeLinecap="round" />
              </g>
            ) : (
              <path d="M37 50 Q38 70 52 74.5 Q60 76.5 68 74.5 Q82 70 83 50 Q78 64.5 68 66.5 Q60 68.5 52 66.5 Q42 64.5 37 50 Z" fill={hair} stroke={hairDark} strokeWidth="1.1" strokeLinejoin="round" />
            )}
            <ellipse cx="60" cy="64" rx="4.2" ry="1.9" fill="#a85f4a" />
          </>
        ) : surpresa ? (
          <ellipse className="ch-mouth" cx="60" cy="63.5" rx="3.4" ry="4.4" fill="#6b3a2a" />
        ) : look.expressao === 'alegria' ? (
          <g className="ch-mouth">
            <path d="M51.5 61.5 Q60 71 68.5 61.5 Q60 65.5 51.5 61.5 Z" fill="#7a3b2a" />
            <path d="M55.5 66.4 Q60 69.4 64.5 66.4 Q60 64.8 55.5 66.4 Z" fill="#d97b6a" />
          </g>
        ) : (
          <path
            className="ch-mouth"
            d={look.expressao === 'sorriso' ? 'M52.5 61.5 Q60 69 67.5 61.5' : 'M54.5 62.5 Q60 66.8 65.5 62.5'}
            stroke="#6b3a2a"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
        )}

        {/* cabelo: frente, com volume, risca e mechas de luz */}
        {!hood && a.hairStyle === 'curto' && (
          <g>
            <path d="M33 47 Q32 18 60 17 Q88 18 87 47 Q83 32 70 29.5 Q54 26.5 42 33.5 Q35 38 33 47 Z" fill={hair} stroke={hairDark} strokeWidth="1.1" strokeLinejoin="round" />
            <path d="M42 31 Q54 23.5 70 25" stroke={hairLight} strokeWidth="3.2" fill="none" strokeLinecap="round" opacity=".3" />
          </g>
        )}
        {!hood && (a.hairStyle === 'longo' || a.hairStyle === 'ondulado' || a.hairStyle === 'tranca') && (
          <g>
            <path d="M33 49 Q33 17 60 16 Q87 17 87 49 Q81 30 61.5 29 Q60 34 58.5 29 Q39 30 33 49 Z" fill={hair} stroke={hairDark} strokeWidth="1.1" strokeLinejoin="round" />
            <path d="M43 29 Q50 22.5 57 22 M77 29 Q70 22.5 63 22" stroke={hairLight} strokeWidth="2.8" fill="none" strokeLinecap="round" opacity=".5" />
            <path d="M40 34 Q48 26 56 25 M80 34 Q72 26 64 25 M37 41 Q42 32 50 29 M83 41 Q78 32 70 29" stroke={hairLight} strokeWidth="1.5" fill="none" strokeLinecap="round" opacity=".32" />
            {a.hairStyle !== 'tranca' && (
              <g fill={hair} stroke={hairDark} strokeWidth="1" strokeLinejoin="round">
                <path d={a.hairStyle === 'ondulado' ? 'M35 42 Q31 58 37 68 Q32 80 39 92 Q45 82 43 64 Q42 50 35 42 Z' : 'M35 42 Q31 68 38 94 Q45 84 43.5 60 Q42.5 48 35 42 Z'} />
                <path d={a.hairStyle === 'ondulado' ? 'M85 42 Q89 58 83 68 Q88 80 81 92 Q75 82 77 64 Q78 50 85 42 Z' : 'M85 42 Q89 68 82 94 Q75 84 76.5 60 Q77.5 48 85 42 Z'} />
              </g>
            )}
          </g>
        )}
        {!hood && a.hairStyle === 'cacheado' && (
          <g fill={hair} stroke={hairDark} strokeWidth="1">
            {[[38, 38], [45, 26], [58, 20.5], [71, 23], [81, 32], [85, 44], [35, 46]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={i === 2 ? 11 : 9.5} />
            ))}
            <path d="M46 24 Q52 19 59 19.5 M70 25 Q76 27 79 32" stroke={hairLight} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity=".3" />
          </g>
        )}
        {!hood && a.hairStyle === 'coque' && (
          <g>
            <circle cx="60" cy="13" r="10.5" fill={hair} stroke={hairDark} strokeWidth="1.1" />
            <path d="M53 9 Q60 5.5 67 9" stroke={hairLight} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity=".3" />
            <path d="M50.5 19.5 Q60 24 69.5 19.5" stroke={faixa} strokeWidth="3.4" fill="none" strokeLinecap="round" />
            <path d="M33 47 Q34 19 60 18 Q86 19 87 47 Q80 31 60 30.5 Q40 31 33 47 Z" fill={hair} stroke={hairDark} strokeWidth="1.1" strokeLinejoin="round" />
            <path d="M42 30 Q54 24 68 25" stroke={hairLight} strokeWidth="2.8" fill="none" strokeLinecap="round" opacity=".5" />
          </g>
        )}
        {!hood && a.hairStyle === 'raspado' && (
          <g fill="none" strokeLinecap="round">
            <path d="M37 40 Q42 21 60 20.5 Q78 21 83 40" stroke={hair} strokeWidth="5.5" opacity=".3" />
            <path d="M44 27 Q54 21.5 66 22.5" stroke={hairLight} strokeWidth="2.4" opacity=".45" />
          </g>
        )}
        {/* faixa tecida vinho com fio dourado, como no conceito */}
        {!hood && !head && a.hairStyle !== 'raspado' && (
          <g strokeLinejoin="round">
            <path d="M34.5 40.5 Q60 27 85.5 40.5 L84 31 Q60 18.5 36 31 Z" fill={faixa} stroke={shade(faixa, -0.3)} strokeWidth="1.1" />
            <path d="M36.5 37.5 Q60 25 83.5 37.5 M37.5 33.5 Q60 21.5 82.5 33.5" stroke="#e2bf6e" strokeWidth="1.2" strokeDasharray="3.2 2.2" fill="none" opacity=".95" />
            <path d="M60 24.5 L63 28 L60 31.5 L57 28 Z" fill="#e2bf6e" />
          </g>
        )}
        {hood && (
          <g>
            <path d="M31 57 Q30 13 60 12 Q90 13 89 57 Q84 28 60 27 Q36 28 31 57 Z" fill={mantleColor} stroke={shade(mantleColor, -0.3)} strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M36 50 Q38 27 60 25.5 Q82 27 84 50" stroke={shade(mantleColor, 0.22)} strokeWidth="2.4" fill="none" opacity=".7" strokeLinecap="round" />
          </g>
        )}

        {/* acessório de cabeça */}
        {head?.kind === 'lenco' && !hood && (
          <g strokeLinejoin="round">
            <path d="M32 49 Q32 15 60 14 Q88 15 88 49 Q77 32 60 32 Q43 32 32 49 Z" fill={head.color ?? '#d9c7a0'} stroke={shade(head.color ?? '#d9c7a0', -0.28)} strokeWidth="1.2" />
            <path d="M34 42 Q60 29.5 86 42" stroke={shade(head.color ?? '#d9c7a0', -0.22)} strokeWidth="2.4" fill="none" />
            <path d="M84 42 Q91 58 86 76 L79 72 Q82 56 80 45 Z" fill={head.color ?? '#d9c7a0'} stroke={shade(head.color ?? '#d9c7a0', -0.28)} strokeWidth="1" />
            <g fill={shade(head.color ?? '#d9c7a0', -0.3)} opacity=".3">
              {[[48, 24], [60, 21], [72, 24], [54, 28.5], [66, 28.5]].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="1.6" />
              ))}
            </g>
          </g>
        )}
        {head?.kind === 'louros' && (
          <g fill="#6f8f4e" stroke="#4d6834" strokeWidth=".8">
            {[-1, 1].map((side) =>
              [0, 1, 2, 3, 4].map((i) => (
                <ellipse
                  key={`${side}${i}`}
                  cx={60 + side * (7 + i * 5.5)}
                  cy={25 + i * 3.6}
                  rx="4.6"
                  ry="2.3"
                  transform={`rotate(${side * (18 + i * 13)} ${60 + side * (7 + i * 5.5)} ${25 + i * 3.6})`}
                />
              )),
            )}
          </g>
        )}
        {neck?.kind === 'colar' && (
          <g>
            <path d="M49 71 Q60 83 71 71" stroke={couroEscuro} strokeWidth="1.4" fill="none" />
            {[51, 55.5, 60, 64.5, 69].map((x, i) => (
              <circle key={x} cx={x} cy={i === 2 ? 79.5 : i % 4 === 0 ? 74 : 77.5} r="2.3" fill={i % 2 ? '#3e7c8c' : '#b9772f'} stroke="rgba(59,36,20,.45)" strokeWidth=".7" />
            ))}
          </g>
        )}

        {/* acessório de mão (mão direita) */}
        <g className="ch-hand-item">
          {hand?.kind === 'cajado' && (
            <g>
              <path d="M97 152 L97 54 Q97 41 105 41 Q112 41 112 50" stroke="#6b4423" strokeWidth="4.6" fill="none" strokeLinecap="round" />
              <path d="M97 84 L97 118" stroke="#8a5a2b" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="93" cy="117" r="5.8" fill={skin} stroke={skinDark} strokeWidth=".9" />
            </g>
          )}
          {hand?.kind === 'pergaminho' && (
            <g>
              <rect x="88" y="104" width="8" height="25" rx="3.5" fill="#efe3c4" stroke="#b38a3e" strokeWidth="1" transform="rotate(-18 92 116)" />
              <rect x="87" y="102" width="10" height="4.5" rx="2.2" fill="#b38a3e" transform="rotate(-18 92 116)" />
              <path d="M90.5 112 h4 M90 117 h4" stroke="#b38a3e" strokeWidth="1" transform="rotate(-18 92 116)" />
              <circle cx="92" cy="117" r="5.8" fill={skin} stroke={skinDark} strokeWidth=".9" />
            </g>
          )}
          {hand?.kind === 'lamparina' && (
            <g>
              <path d="M84 124 Q93 131 105 122 L103 119 Q94 124 86 120 Z" fill="#b38a3e" stroke="#8a6420" strokeWidth="1" strokeLinejoin="round" />
              <path className="ch-flame" d="M103 119 Q100.5 112 104 107 Q107.5 113 105.5 119 Z" fill="#ffcf6b" stroke="#e08a2e" strokeWidth=".8" strokeLinejoin="round" />
              <circle cx="92" cy="117" r="5.8" fill={skin} stroke={skinDark} strokeWidth=".9" />
            </g>
          )}
          {hand?.kind === 'cesto' && (
            <g strokeLinejoin="round">
              <path d="M83 121 L103 121 L99.5 136 L86.5 136 Z" fill="#b38a3e" stroke="#7a5230" strokeWidth="1.1" />
              <path d="M84 126 H102 M85.5 131 H100.5" stroke="#7a5230" strokeWidth="1.3" />
              <path d="M87 121 Q93 108 99 121" stroke="#7a5230" strokeWidth="2.2" fill="none" />
              <circle cx="92" cy="117" r="5.8" fill={skin} stroke={skinDark} strokeWidth=".9" />
            </g>
          )}
        </g>
      </g>
    </svg>
  )
}
