import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { GameIcon } from '../../components/GameIcon'
import { AjudaMapa, CabecalhoMapa, ContadorEstrelas } from '../../components/map/aventura/Interface'
import { RegiaoTrilha, type Marco } from '../../components/map/trilha/Trilha'
import { estadoDoMarco, rotuloDoEstado } from '../../services/game/marcos'
import { JanelaFaseQuiz } from '../../components/map/aventura/JanelaFaseQuiz'
import { ARTE_DILUVIO, ARTE_EDEN } from '../../data/mapas/artes'
import { resolveQuality } from '../../character3d/quality'
import { QUIZ_REGIONS, type QuizNode } from '../../data/quiz/regions'
import { getFreeMode } from '../../services/game/freeModes'
import { isQuizRegionUnlocked, quizAvatarNode, quizCompletion, quizNodeState } from '../../services/game/quizMap'
import { useGame } from '../../state/GameContext'

/*
 * MAPA DO MODO QUIZ — mesma questão gráfica do Modo História (decisão do
 * Matheus em 16/12/2026): regiões pintadas verdes do Éden/Dilúvio, mesmos
 * estandartes, placas e cores. Muda só o conteúdo (desafios por dificuldade).
 */


const NIVEL_DA_REGIAO: Record<string, string> = { vale: 'Iniciante', planicie: 'Intermediário', montanhas: 'Avançado', torre: 'Especialista' }


const ATALHOS = [
  { to: '/quiz/treino/contra-o-tempo', label: 'Desafio por tempo', icone: 'clock' },
  { to: '/quiz/treino/tema', label: 'Desafio por tema', icone: 'users' },
  { to: '/quiz/treino/dificuldade', label: 'Desafio avançado', icone: 'trophy' },
  { to: '/quiz/treino/aleatorias', label: 'Perguntas aleatórias', icone: 'scroll' },
] as const

export default function QuizMap() {
  const { progress, settings } = useGame()
  const [toast, setToast] = useState('')
  const [ajuda, setAjuda] = useState(false)
  const [aberto, setAberto] = useState<QuizNode | null>(null)
  const avatar = quizAvatarNode(progress)
  const comp = quizCompletion(progress)
  const [regiaoId, setRegiaoId] = useState(avatar.regionId)
  const regiao = QUIZ_REGIONS.find((r) => r.id === regiaoId) ?? QUIZ_REGIONS[0]
  const ri = QUIZ_REGIONS.indexOf(regiao)
  const open = isQuizRegionUnlocked(regiao.id, progress)
  const arte = ri % 2 === 0 ? ARTE_EDEN : ARTE_DILUVIO
  const leve = resolveQuality(settings.graphics) !== 'alta'
  const pts = regiao.nodes.map((n, i) => ({ id: n.id, x: arte.pontos[i].x * arte.largura, y: arte.pontos[i].y * arte.altura }))
  const feitos = regiao.nodes.filter((n) => quizNodeState(n.id, progress) === 'concluido').length
  const marcos: Marco[] = regiao.nodes.map((n, i) => {
    const estrelas = progress.quiz.nodes[n.id]?.bestStars ?? 0
    const estado = estadoDoMarco(quizNodeState(n.id, progress), n.id === avatar.id)
    return {
      tipo: 'fase', id: n.id, numero: i + 1, estado, estrelas, icone: getFreeMode(n.mode)?.icon,
      rotulo: `${regiao.title}, desafio ${i + 1}: ${n.title}. ${rotuloDoEstado(estado, estrelas, 'quiz')}`,
      onClick: () => setAberto(n),
    }
  })

  useEffect(() => {
    window.setTimeout(() => document.querySelector(`[data-qnode="${regiao.id === avatar.regionId ? avatar.id : regiao.nodes[0].id}"]`)?.scrollIntoView({ block: 'center' }), 60)
  }, [regiao.id, avatar.id, avatar.regionId, regiao.nodes])
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(t)
  }, [toast])

  return (
    <div className="av-mapa av-historia quiz-map">
      <CabecalhoMapa titulo="Modo Quiz" subtitulo="Caminho dos Escribas" icone="cerebro" onAjuda={() => setAjuda(true)}>
        <label className="av-placa av-dificuldade">
          <span className="av-placa-rotulo">Dificuldade</span>
          <select value={regiao.id} onChange={(e) => setRegiaoId(e.target.value)} aria-label="Dificuldade (região do mapa)">
            {QUIZ_REGIONS.map((r) => (
              <option key={r.id} value={r.id}>{NIVEL_DA_REGIAO[r.id] ?? r.title}{isQuizRegionUnlocked(r.id, progress) ? '' : ' (bloqueada)'}</option>
            ))}
          </select>
          <span className="av-placa-num" aria-label={`${feitos} de ${regiao.nodes.length} concluídos nesta região`}><GameIcon name="flag" size={18} /> {feitos} / {regiao.nodes.length}</span>
        </label>
        <ContadorEstrelas estrelas={comp.stars} max={comp.maxStars} baus={0} onBau={() => setToast('No Modo Quiz, a recompensa vem ao concluir cada desafio pela primeira vez.')} />
      </CabecalhoMapa>

      <div className="av-coluna" role="region" aria-label="Mapa de desafios">
        <section id={regiao.id} className={`av-trecho ${open ? '' : 'is-locked'}`} aria-labelledby={`${regiao.id}-t`}>
          <RegiaoTrilha
            W={arte.largura}
            H={arte.altura}
            arte={{ regiao: arte, leve }}
            atributo="data-qnode"
            pontos={pts}
            marcos={marcos}
            avatar={regiao.nodes.some((n) => n.id === avatar.id) ? { id: avatar.id } : null}
          >
            <h2 id={`${regiao.id}-t`} className="av-fita-regiao"><span>{regiao.title}</span></h2>
            {!open && (
              <p className="av-aviso-bloqueio">
                <GameIcon name="lock" size={26} /> Conclua todos os desafios de {QUIZ_REGIONS[ri - 1]?.title} para abrir esta região.
              </p>
            )}
          </RegiaoTrilha>
        </section>
      </div>

      <nav className="av-atalhos" aria-label="Treino livre">
        {ATALHOS.map((a) => (
          <Link key={a.to} to={a.to} className="av-atalho">
            <GameIcon name={a.icone} size={34} />
            <span>{a.label}</span>
          </Link>
        ))}
      </nav>

      {aberto && <JanelaFaseQuiz node={aberto} onFechar={() => setAberto(null)} />}
      {ajuda && (
        <AjudaMapa
          onFechar={() => setAjuda(false)}
          itens={[
            { icone: 'shield', texto: 'Cada dificuldade é uma região do mapa: Iniciante, Intermediário, Avançado e Especialista. Troque no seletor.' },
            { icone: 'flag', texto: 'A trilha começa embaixo. Toque num desafio para ver as regras e começar.' },
            { icone: 'star', texto: 'Cada desafio dá até 3 estrelas. A primeira conclusão rende XP extra e libera o próximo.' },
            { icone: 'lock', texto: 'A região seguinte abre quando todos os desafios da anterior forem concluídos.' },
            { icone: 'cerebro', texto: 'Os botões de baixo levam ao treino livre. O Modo Quiz tem progresso próprio, separado do Modo História.' },
          ]}
        />
      )}
      <p className="map-toast" role="status" aria-live="polite">{toast && <span>{toast}</span>}</p>
    </div>
  )
}
