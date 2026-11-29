import { Link } from 'react-router-dom'
import { PaginaAventura } from '../components/map/aventura/PaginaAventura'
import { CENARIO_PAGINAS } from '../data/mapas/cenarios'

export default function NotFound() {
  return (
    <PaginaAventura titulo="Caminho perdido" subtitulo="Este lugar não está no mapa" icone="compass" cenario={CENARIO_PAGINAS.entrada} estreita>
      <section className="panel center stack">
        <p className="eyebrow">Página não encontrada</p>
        <h1>Este caminho não está no mapa</h1>
        <p className="muted">O endereço pode ter mudado ou não existir.</p>
        <Link to="/" className="btn btn-gold">Voltar ao início</Link>
      </section>
    </PaginaAventura>
  )
}
