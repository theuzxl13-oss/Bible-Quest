import type { MouseEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Character } from '../components/character/Character'
import { GameIcon } from '../components/GameIcon'
import { Icon } from '../components/Icon'
import { CenarioFundo } from '../components/map/aventura/CenarioFundo'
import { newAppearance } from '../data/character/bases'
import { CENARIO_PAGINAS } from '../data/mapas/cenarios'
import { useGame } from '../state/GameContext'
import { FaixaBordada } from './onboarding/moldura'
import '../styles/telas/site-apresentacao.css'

const BASE = import.meta.env.BASE_URL ?? './'
const CONTATO = 'questbible01@gmail.com'

const GALERIA = [
  {
    src: `${BASE}mapas/genesis/eden.webp`,
    alt: 'Mapa ilustrado do jardim do Éden, com rio, árvores e caminho de aventura.',
    titulo: 'Mapas para explorar',
    texto: 'A trilha da História passa por regiões ilustradas, fases e baús.',
  },
  {
    src: `${BASE}images/art/creation-eden.webp`,
    alt: 'Paisagem exuberante com árvores, lago e montanhas iluminadas, representando o Éden.',
    titulo: 'Histórias com arte',
    texto: 'Pinturas em domínio público acompanham as cenas e a Biblioteca.',
  },
  {
    src: `${BASE}images/art/moses-redsea.webp`,
    alt: 'O povo atravessando entre águas verdes e agitadas sob um céu noturno.',
    titulo: 'Da criação ao Monte Nebo',
    texto: 'Os cinco primeiros livros da Bíblia já têm fases, perguntas e referências para conferir.',
  },
]


/** Âncora interna da vitrine: o jogo usa HashRouter, então href="#modos"
 * viraria uma rota inexistente. Rola até a seção sem trocar o hash. */
function AncoraSecao({ secao, className, children, ariaLabel }: { secao: string; className?: string; children: ReactNode; ariaLabel?: string }) {
  const ir = (e: MouseEvent) => {
    e.preventDefault()
    document.getElementById(secao)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return <a href={`#${secao}`} className={className} aria-label={ariaLabel} onClick={ir}>{children}</a>
}

/**
 * Página pública de apresentação (build `site`, hospedado na Cloudflare Pages).
 * A raiz apresenta o jogo e o botão principal entra no fluxo atual, respeitando
 * perfil/personagem já salvos neste navegador. Prévia e Android não usam esta
 * página como entrada: lá a raiz continua sendo a tela de boas-vindas do jogo.
 */
export default function SiteHome() {
  const { profile } = useGame()
  const destino = !profile ? '/boas-vindas' : !profile.character ? '/personagem' : '/painel'
  const personagem = profile?.character ?? newAppearance('feminino', 'Aventureira')

  return (
    <div className="site-home">
      <a
        className="skip-link"
        href="#conteudo"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('conteudo')?.focus()
        }}
      >
        Pular para o conteúdo
      </a>

      <header className="site-topo">
        <div className="container site-topo-inner">
          <AncoraSecao secao="inicio" className="site-marca" ariaLabel="Bible Quest — início">
            <span className="site-marca-selo" aria-hidden="true">
              <svg viewBox="0 0 32 32" width="28" height="28">
                <path d="M16 4v24M9 11h14" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
                <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="1.2" opacity=".55" />
              </svg>
            </span>
            <span>Bible Quest</span>
          </AncoraSecao>
          <nav className="site-nav" aria-label="Seções do site">
            <AncoraSecao secao="modos">Modos</AncoraSecao>
            <AncoraSecao secao="como-funciona">Como funciona</AncoraSecao>
            <AncoraSecao secao="galeria">Galeria</AncoraSecao>
          </nav>
          <Link to={destino} className="btn btn-gold site-topo-jogar">
            Jogar agora <Icon name="arrowRight" />
          </Link>
        </div>
      </header>

      <main id="conteudo" tabIndex={-1}>
        <section className="site-hero" id="inicio" aria-labelledby="site-titulo">
          <CenarioFundo cenario={CENARIO_PAGINAS.entrada} />
          <div className="container site-hero-grid">
            <div className="site-hero-texto">
              <p className="site-selo">Kzann Tech apresenta</p>
              <h1 id="site-titulo">Bible Quest</h1>
              <p className="site-chamada">Uma jornada pelas Escrituras, para jogar direto no navegador.</p>
              <p className="site-lead">
                Crie seu personagem, monte seu acampamento e avance por histórias e desafios bíblicos com mapas,
                perguntas, recompensas e uma biblioteca para continuar aprendendo.
              </p>
              <div className="site-acoes">
                <Link to={destino} className="btn btn-gold btn-lg site-cta">
                  Jogar agora <Icon name="arrowRight" />
                </Link>
                <AncoraSecao secao="modos" className="btn site-btn-claro btn-lg">
                  Conhecer os modos
                </AncoraSecao>
              </div>
              <ul className="site-selos" aria-label="Características do jogo">
                <li>Conta Google opcional</li>
                <li>Progresso salvo e sincronizável</li>
                <li>Para todas as idades</li>
              </ul>
            </div>

            <div className="site-hero-cena" aria-label="Personagem do Bible Quest no acampamento">
              <div className="site-placa-personagem">
                <span>Seu aventureiro</span>
                <strong>Seu personagem na jornada</strong>
              </div>
              <Character
                appearance={personagem}
                live
                size={300}
                pose="idle"
                title="Personagem original do Bible Quest, de túnica e bolsa, pronto para a jornada"
              />
              <FaixaBordada style={{ width: '72%' }} />
            </div>
          </div>
        </section>

        <section className="site-secao" id="modos" aria-labelledby="modos-titulo">
          <div className="container">
            <p className="site-eyebrow">Dois caminhos, uma jornada</p>
            <h2 id="modos-titulo">Escolha como quer jogar</h2>
            <div className="site-modos">
              <article className="site-modo site-modo-historia">
                <div className="site-modo-icone"><GameIcon name="book" size={54} /></div>
                <p className="site-modo-etiqueta">Modo História</p>
                <h3>Avance livro por livro</h3>
                <p>
                  O Pentateuco completo já está jogável: Gênesis, Êxodo, Levítico, Números e Deuteronômio, em 49
                  fases, com referências bíblicas para conferir cada história.
                </p>
                <ul>
                  <li>Mapas e baús de recompensa</li>
                  <li>Cenas, aprendizado e estrelas</li>
                  <li>Progressão compartilhada com o Quiz</li>
                </ul>
              </article>

              <article className="site-modo site-modo-quiz">
                <div className="site-modo-icone"><GameIcon name="shield" size={54} /></div>
                <p className="site-modo-etiqueta">Modo Quiz</p>
                <h3>Teste o que você sabe</h3>
                <p>
                  Enfrente o Caminho dos Escribas em 4 regiões e 24 desafios, treine em 10 modalidades e volte
                  para o desafio diário.
                </p>
                <ul>
                  <li>Perguntas de vários tipos</li>
                  <li>Treino livre e revisão inteligente</li>
                  <li>XP, níveis, conquistas e recordes</li>
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section className="site-secao site-secao-clara" id="como-funciona" aria-labelledby="como-titulo">
          <div className="container site-como-grid">
            <div>
              <p className="site-eyebrow">Como funciona</p>
              <h2 id="como-titulo">Comece em poucos passos</h2>
              <ol className="site-passos">
                <li>
                  <span>1</span>
                  <div>
                    <h3>Crie seu personagem</h3>
                    <p>Escolha entre o personagem masculino e o feminino e dê um nome a ele. Ele acompanha você em todo o jogo.</p>
                  </div>
                </li>
                <li>
                  <span>2</span>
                  <div>
                    <h3>Chegue ao acampamento</h3>
                    <p>Sua Central reúne missões, Biblioteca, recompensas e os dois modos.</p>
                  </div>
                </li>
                <li>
                  <span>3</span>
                  <div>
                    <h3>Jogue e aprenda</h3>
                    <p>Conclua fases e desafios, ganhe XP e estrelas e revise o que aprendeu quando quiser.</p>
                  </div>
                </li>
              </ol>
            </div>

            <aside className="site-android" aria-labelledby="android-titulo">
              <p className="site-android-selo">Aplicativo Android</p>
              <h3 id="android-titulo">Em breve na Google Play</h3>
              <p>
                A versão para Android está em preparação para a loja. Enquanto isso, você já pode jogar a versão
                completa pelo navegador, no celular ou no computador.
              </p>
              <Link to={destino} className="btn btn-gold btn-lg site-cta">
                Jogar pelo navegador <Icon name="arrowRight" />
              </Link>
            </aside>
          </div>
        </section>

        <section className="site-secao" id="galeria" aria-labelledby="galeria-titulo">
          <div className="container">
            <p className="site-eyebrow">Um pouco da jornada</p>
            <h2 id="galeria-titulo">Mapas, arte e histórias</h2>
            <div className="site-galeria">
              {GALERIA.map((item) => (
                <figure key={item.titulo} className="site-galeria-item">
                  <img src={item.src} alt={item.alt} loading="lazy" />
                  <figcaption>
                    <strong>{item.titulo}</strong>
                    <span>{item.texto}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="site-final" aria-labelledby="final-titulo">
          <div className="container site-final-inner">
            <div>
              <p className="site-eyebrow">Pronto para começar?</p>
              <h2 id="final-titulo">Sua jornada começa agora</h2>
              <p>Entre pelo navegador, crie seu personagem e dê o primeiro passo pelas Escrituras.</p>
            </div>
            <Link to={destino} className="btn btn-gold btn-lg site-cta">
              Jogar agora <Icon name="arrowRight" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="site-rodape">
        <div className="container site-rodape-inner">
          <div>
            <p className="site-rodape-marca">Bible Quest</p>
            <p>Uma jornada pelas Escrituras. Um produto Kzann Tech.</p>
          </div>
          <nav aria-label="Links do rodapé">
            <AncoraSecao secao="modos">Modos</AncoraSecao>
            <AncoraSecao secao="como-funciona">Como funciona</AncoraSecao>
            <a href={`${BASE}privacidade/`}>Política de Privacidade</a>
            <a href={`mailto:${CONTATO}`}>{CONTATO}</a>
          </nav>
        </div>
      </footer>
    </div>
  )
}
