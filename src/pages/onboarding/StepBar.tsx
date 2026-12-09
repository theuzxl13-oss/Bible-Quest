import { FaixaBordada } from './moldura'

// a etapa "Entrada" (tela de chegada) saiu na reformulação visual: a personalização leva direto à Central

const STEPS = ['Boas-vindas', 'Identificação', 'Personagem', 'Personalização']

/** Indicador das etapas de criação do jogador. */
export function StepBar({ current }: { current: number }) {
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 4, width: '100%' }}>
    <ol className="stepbar" aria-label={`Etapa ${current} de ${STEPS.length}: ${STEPS[current - 1]}`}>
      {STEPS.map((s, i) => (
        <li key={s} className={i + 1 === current ? 'is-on' : i + 1 < current ? 'is-done' : ''} aria-current={i + 1 === current ? 'step' : undefined}>
          <span>{i + 1}</span>
          <em>{s}</em>
        </li>
      ))}
    </ol>
    <FaixaBordada style={{ marginTop: -8, marginBottom: 10 }} />
    </div>
  )
}
