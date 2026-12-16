import { Link } from 'react-router-dom'
import { VERSAO } from '../versao'
import { ANDROID } from '../plataforma'
import { ArtImage } from '../components/ArtImage'
import { PageHeader } from '../components/ui'
import { ART, commonsUrl } from '../data/images'
import { STORY_SEQUENCE } from '../data/story'
import { FREE_MODES } from '../services/game/freeModes'
import { PRACTICE_DAILY_CAP } from '../services/game/scoring'
import { QUESTIONS, QUESTION_TYPE_LABEL } from '../data/questions'
import { PaginaAventura } from '../components/map/aventura/PaginaAventura'
import { useGame } from '../state/GameContext'
import { CENARIO_PAGINAS } from '../data/mapas/cenarios'

/** Política de Privacidade publicada (public/privacidade/index.html, no GitHub Pages). */
export const URL_POLITICA_PRIVACIDADE = 'https://theuzxl13-oss.github.io/Bible-Quest/privacidade/'

export default function About() {
  const { cloud } = useGame()
  return (
    <PaginaAventura titulo="Sobre" subtitulo="O jogo e os créditos" icone="scroll" cenario={CENARIO_PAGINAS.sobre} estreita>
      <PageHeader eyebrow="Sobre o jogo" title="Bible Quest">
        Uma jornada pelas Escrituras. Um jogo educativo da Kzann Tech para todas as idades.
      </PageHeader>

      <figure className="about-figure">
        <ArtImage art="moses-redsea" className="about-img" sizes="(min-width: 900px) 760px, 100vw" />
      </figure>

      <section className="panel stack">
        <h2>Como jogar</h2>
        <h3>Modo História</h3>
        <ol className="steps">
          <li>Abra o mapa da jornada. Ela começa em Gênesis e segue a ordem dos 66 livros até Apocalipse.</li>
          <li>Cada experiência tem 7 etapas: introdução, narrativa, referências bíblicas, aprendizado, desafio, resultado e recompensa.</li>
          <li>No desafio você tem 3 tentativas e precisa acertar ao menos 60% para concluir e liberar a próxima experiência.</li>
          <li>Experiências concluídas podem ser revisitadas a qualquer momento, sem perder o progresso.</li>
        </ol>
        <h3>Modo Quiz</h3>
        {ANDROID ? (
          <p>Escolha qualquer modalidade, quando quiser: {FREE_MODES.map((m) => m.title).join(', ')}. Há também o desafio diário.</p>
        ) : (
          <p>Escolha qualquer modalidade, quando quiser: {FREE_MODES.map((m) => m.title).join(', ')}. Há também o desafio diário e salas multiplayer em demonstração.</p>
        )}
        <h3>Evolução compartilhada</h3>
        <p>
          XP, níveis, medalhas, conquistas, histórico e sequência diária são os mesmos nos dois modos. Para evitar
          acúmulo infinito: repetir uma experiência concluída só rende XP se você superar sua melhor pontuação; o Modo
          Livre tem um limite de {PRACTICE_DAILY_CAP} XP por dia; e a recompensa do desafio diário vale uma vez por dia.
        </p>
        <p>
          Hoje estão disponíveis {STORY_SEQUENCE.length} experiências do Pentateuco completo (Gênesis, Êxodo, Levítico, Números e Deuteronômio) e {QUESTIONS.length} perguntas
          nas modalidades: {Object.values(QUESTION_TYPE_LABEL).join(', ')}.
        </p>
      </section>

      <section className="panel stack">
        <h2>Conteúdo bíblico</h2>
        <p>
          Os trechos bíblicos são da <strong>Almeida Revista e Corrigida, edição de 1911</strong>, que está em domínio
          público, com ortografia atualizada. Usamos apenas trechos curtos, sempre com referência. Traduções protegidas
          por direitos autorais não são reproduzidas.
        </p>
        <p>
          As introduções marcadas como <span className="tag tag-narrative">Narrativa dramatizada</span> são textos de
          ambientação da equipe: não são citações bíblicas e não atribuem falas aos personagens. Os textos de contexto
          histórico indicam quando datas e localizações são debatidas por estudiosos.
        </p>
      </section>

      <section className="panel stack" id="privacidade">
        <h2>Privacidade e segurança</h2>
        <ul className="bullets">
          <li><strong>Dados mínimos:</strong> apelido, selo e faixa etária. Sem telefone, foto ou localização. O e-mail só aparece se você entrar com Google.</li>
          {cloud.user ? (
            <li><strong>Conta Google:</strong> você está conectado{cloud.user.email ? ` como ${cloud.user.email}` : ''}; uma cópia do personagem e do progresso fica guardada na nuvem (Supabase) só para sincronizar entre aparelhos. Saia ou apague a conta em Perfil.</li>
          ) : (
            <li><strong>Somente no dispositivo:</strong> como convidado, tudo fica no armazenamento local {ANDROID ? 'do aplicativo' : 'do navegador'} e nada é enviado a servidores. Entrar com Google é opcional e serve para sincronizar o progresso.</li>
          )}
          <li><strong>Controle:</strong> exporte ou apague seus dados a qualquer momento em Perfil (direitos previstos na LGPD).</li>
          <li><strong>Menores de idade:</strong> recomendamos o acompanhamento de um responsável. O jogo não tem conversa com outras pessoas, compras nem anúncios; crianças só devem entrar com a conta Google de um responsável, com ele por perto.</li>
          {ANDROID ? (
            <li><strong>Sem conversa:</strong> não há chat nem contato com outros jogadores no aplicativo.</li>
          ) : (
            <li><strong>Sem chat aberto:</strong> o multiplayer usará apenas reações predefinidas, sem conversa livre entre desconhecidos.</li>
          )}
          <li><strong>Perfil local:</strong> o perfil de convidado não é uma autenticação segura — qualquer pessoa com acesso ao aparelho vê o progresso. A conta Google protege a cópia na nuvem.</li>
        </ul>
        <p>
          <a href={URL_POLITICA_PRIVACIDADE} target="_blank" rel="noopener noreferrer" className="link">
            Política de Privacidade completa
          </a>
          {ANDROID ? ' (abre no navegador do aparelho)' : ' (abre em outra aba)'}
        </p>
      </section>

      <section className="panel stack">
        <h2>Créditos das imagens</h2>
        <p className="muted">
          Pinturas e litografias em domínio público (artistas falecidos há mais de 100 anos), obtidas no Wikimedia
          Commons. Os arquivos foram redimensionados e convertidos para WebP.
        </p>
        <ul className="credits">
          {Object.values(ART).map((a) => (
            <li key={a.key}>
              <cite>{a.title}</cite> — {a.artist}, {a.year}.{' '}
              <a href={commonsUrl(a.commonsFile)} target="_blank" rel="noreferrer noopener">Fonte no Commons</a>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel stack">
        <h2>Kzann Tech</h2>
        <p>Bible Quest é desenvolvido pela Kzann Tech. Versão {VERSAO}.</p>
        {!ANDROID && (
          <p className="small">
            <Link to="/admin">Prévia do painel administrativo (protótipo, sem autenticação real)</Link>
          </p>
        )}
      </section>
    </PaginaAventura>
  )
}
