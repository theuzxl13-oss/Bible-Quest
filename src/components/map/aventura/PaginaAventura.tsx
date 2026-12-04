import type { ReactNode } from 'react'
import type { IconName } from '../../Icon'
import type { CenarioPartida } from '../../../data/mapas/cenarios'
import { CenarioFundo } from './CenarioFundo'
import { CabecalhoPagina, type Voltar } from './Interface'

/**
 * Moldura das telas do jogo no visual de aventura: paisagem ao fundo, placa de
 * pergaminho no topo e o conteúdo em painéis de pergaminho e madeira.
 * `voltar` muda o destino do botão de voltar (padrão: o acampamento);
 * `estreita` limita a largura do conteúdo (telas de leitura e de formulário).
 */
export function PaginaAventura({ titulo, subtitulo, icone, cenario, voltar, estreita, noite, children }: {
  titulo: string
  subtitulo: string
  icone: IconName
  cenario: CenarioPartida
  voltar?: Voltar
  estreita?: boolean
  noite?: boolean
  children: ReactNode
}) {
  return (
    <div className={`av-pagina ${cenario.identidade ? `av-${cenario.identidade}` : ''}`}>
      <CenarioFundo cenario={cenario} noite={noite} />
      <CabecalhoPagina titulo={titulo} subtitulo={subtitulo} icone={icone} voltar={voltar} />
      <div className={`av-pagina-corpo container stack-lg ${estreita ? 'av-estreita' : ''}`}>{children}</div>
    </div>
  )
}
