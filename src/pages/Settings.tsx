import { Link } from 'react-router-dom'
import type { BodyBuild, FontScale } from '../types'
import { Notice, PageHeader } from '../components/ui'
import { useGame } from '../state/GameContext'
import { QUALITY_LABEL, resolveQuality } from '../character3d/quality'
import type { Settings } from '../types'
import { ANDROID } from '../plataforma'
import { PaginaAventura } from '../components/map/aventura/PaginaAventura'
import { Character } from '../components/character/Character'
import { BASES } from '../data/character/bases'
import { bodyOf } from '../data/character/look'
import { trocarPersonagem } from '../services/game/aparencia'
import { CENARIO_PAGINAS } from '../data/mapas/cenarios'

const GRAPHICS: { id: Settings['graphics']; label: string; help: string }[] = [
  { id: 'auto', label: 'Automática', help: 'Escolhe conforme a capacidade do aparelho.' },
  { id: 'alta', label: 'Alta', help: 'Personagem 3D com sombras, tecidos e iluminação completos.' },
  { id: 'leve', label: 'Leve', help: 'Personagem 3D sem sombras projetadas, para aparelhos mais simples.' },
  { id: '2d', label: '2D', help: 'Personagem desenhado em 2D, sem 3D. Ideal para aparelhos muito antigos.' },
]

const FONTS: { id: FontScale; label: string }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'grande', label: 'Grande' },
  { id: 'extra', label: 'Extra grande' },
]

function Toggle({ id, label, help, checked, onChange }: { id: string; label: string; help: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="toggle-row">
      <div>
        <label htmlFor={id} className="toggle-label">{label}</label>
        <p id={`${id}-h`} className="small muted">{help}</p>
      </div>
      <input id={id} type="checkbox" role="switch" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-describedby={`${id}-h`} />
    </div>
  )
}

export default function SettingsPage() {
  const { settings, updateSettings, profile, cloud, saveCharacter } = useGame()
  const speech = typeof window !== 'undefined' && 'speechSynthesis' in window
  return (
    <PaginaAventura titulo="Configurações" subtitulo="Ajustes do jogo" icone="settings" cenario={CENARIO_PAGINAS.configuracoes} estreita>
      <PageHeader eyebrow="Configurações" title="Preferências e acessibilidade">
        As preferências ficam salvas neste dispositivo{cloud.user ? ' e sincronizam com sua conta Google' : ''}.
      </PageHeader>

      <section className="panel stack" aria-labelledby="leit">
        <h2 id="leit">Leitura</h2>
        <fieldset className="field">
          <legend>Tamanho do texto</legend>
          <div className="chips">
            {FONTS.map((f) => (
              <label key={f.id} className={`chip ${settings.fontScale === f.id ? 'is-on' : ''}`}>
                <input type="radio" name="font" checked={settings.fontScale === f.id} onChange={() => updateSettings({ fontScale: f.id })} />
                {f.label}
              </label>
            ))}
          </div>
        </fieldset>
        <Toggle id="contrast" label="Alto contraste" help="Aumenta o contraste de textos, bordas e botões." checked={settings.highContrast} onChange={(v) => updateSettings({ highContrast: v })} />
        <Toggle id="motion" label="Reduzir animações" help="Remove transições e efeitos de movimento." checked={settings.reduceMotion} onChange={(v) => updateSettings({ reduceMotion: v })} />
        {/* leitura em voz alta: oculta no aplicativo Android nesta primeira versão */}
        {!ANDROID && (
          <Toggle
            id="read"
            label="Botões de leitura em voz alta"
            help={speech ? 'Mostra o botão "Ouvir" nas introduções, usando a voz do seu dispositivo.' : 'Seu navegador não oferece síntese de voz.'}
            checked={settings.readAloud}
            onChange={(v) => updateSettings({ readAloud: v })}
          />
        )}
      </section>

      <section className="panel stack" aria-labelledby="jogo">
        <h2 id="jogo">Jogo</h2>
        <Toggle id="timer" label="Mostrar cronômetro" help="Apenas informativo: o tempo nunca altera a pontuação." checked={settings.showTimer} onChange={(v) => updateSettings({ showTimer: v })} />
        <fieldset className="field">
          <legend>Qualidade gráfica do personagem</legend>
          <div className="chips">
            {GRAPHICS.map((g) => (
              <label key={g.id} className={`chip ${settings.graphics === g.id ? 'is-on' : ''}`} title={g.help}>
                <input type="radio" name="graphics" checked={settings.graphics === g.id} onChange={() => updateSettings({ graphics: g.id })} />
                {g.label}
              </label>
            ))}
          </div>
          <small className="muted">{GRAPHICS.find((g) => g.id === settings.graphics)?.help} Em uso agora: {QUALITY_LABEL[resolveQuality(settings.graphics)]}.</small>
        </fieldset>
        <p className="small muted">Atalhos de teclado nas perguntas: teclas 1 a 4 escolhem alternativas; Tab e Enter navegam e confirmam.</p>
        <div className="row-actions">
          <Link to="/boas-vindas" className="btn btn-outline">Rever apresentação</Link>
          {profile && <Link to="/guarda-roupa" className="btn btn-outline">Personalizar personagem</Link>}
        </div>
      </section>

      {profile?.character && (
        <section className="panel stack" aria-labelledby="personagem">
          <h2 id="personagem">Personagem</h2>
          <p className="small muted">
            Só há dois personagens: o masculino e o feminino, cada um exatamente como é. O Personalizar
            mostra só o escolhido e muda o nome; para jogar com o outro, troque aqui — nome e
            progresso ficam.
          </p>
          <fieldset className="field">
            <legend>Personagem escolhido</legend>
            <div className="option-grid">
              {BASES.map((b) => {
                const atual = bodyOf(profile.character!) === b.id
                return (
                  <label key={b.id} className={`option-card ${atual ? 'is-on' : ''}`}>
                    <input
                      type="radio" name="personagem" checked={atual}
                      onChange={() => { if (!atual) saveCharacter(trocarPersonagem(profile.character!, b.id as BodyBuild)) }}
                    />
                    <span className="option-preview">
                      <Character appearance={trocarPersonagem(profile.character!, b.id as BodyBuild)} size={86} pose="still" />
                    </span>
                    <strong>{b.label}</strong>
                    {atual && <span className="chip is-on" aria-hidden="true">Escolhido</span>}
                  </label>
                )
              })}
            </div>
          </fieldset>
          <div className="row-actions">
            <Link to="/guarda-roupa" className="btn btn-outline">Personalizar personagem</Link>
          </div>
        </section>
      )}

      <section className="panel stack" aria-labelledby="priv">
        <h2 id="priv">Privacidade</h2>
        <Notice tone="info" icon="shield">
          {cloud.user
            ? 'Com a conta Google, só o personagem e o progresso são enviados à nuvem para sincronizar entre aparelhos. Não usamos cookies de rastreamento, anúncios ou análise de comportamento.'
            : 'Como convidado, nenhum dado é enviado a servidores. Não usamos cookies de rastreamento, anúncios ou análise de comportamento.'}
          {profile ? <> Gerencie ou apague seus dados em <Link to="/perfil">Perfil</Link>.</> : null}
        </Notice>
        <Link to="/sobre" className="link">Leia a política de privacidade resumida em Sobre</Link>
      </section>
    </PaginaAventura>
  )
}
