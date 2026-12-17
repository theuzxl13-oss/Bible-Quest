import type { ReactNode } from 'react'
import { ArtImage, ArtCredit } from '../../ArtImage'

/**
 * Pintura em moldura de madeira, com uma placa de pergaminho embaixo (título,
 * selos e progresso). Substitui as antigas faixas escuras de topo nas telas da
 * jornada. A pintura e o crédito (domínio público) são os mesmos de antes.
 */
export function QuadroArte({ art, children, priority = true }: { art?: string; children: ReactNode; priority?: boolean }) {
  return (
    <section className="av-quadro">
      {art && (
        <div className="av-quadro-moldura">
          <ArtImage art={art} className="av-quadro-img" priority={priority} sizes="(min-width: 1000px) 960px, 100vw" />
        </div>
      )}
      <div className="av-quadro-placa">
        {children}
        {art && <ArtCredit art={art} />}
      </div>
    </section>
  )
}
