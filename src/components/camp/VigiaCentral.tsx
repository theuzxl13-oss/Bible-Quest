import { useEffect } from 'react'
import { useGame } from '../../state/GameContext'
import { resolveQuality } from '../../character3d/quality'
import { destruirCentral, invalidarSeOutraQualidade } from './cicloCentral'

/*
 * Vigia da Central persistente (sem interface): destrói a cena guardada quando o jogador sai da
 * conta ou muda a qualidade gráfica ou o movimento reduzido nas Configurações, sem esperar a volta
 * à Central. Montado uma vez, junto do App.
 */
export function VigiaCentral() {
  const { profile, settings } = useGame()
  const qualidade = resolveQuality(settings.graphics)
  const reduzido = settings.reduceMotion || (typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  const temPerfil = Boolean(profile)
  useEffect(() => {
    if (!temPerfil) destruirCentral('saiu-da-conta')
  }, [temPerfil])
  useEffect(() => {
    invalidarSeOutraQualidade(qualidade, reduzido)
  }, [qualidade, reduzido])
  return null
}
