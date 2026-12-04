/*
 * CICLO DE VIDA DA CENTRAL 3D PERSISTENTE (docs/relatorios/CENTRAL_3D_PERSISTENTE.md)
 * Uma única cena da Central por sessão. Ao sair da tela ela é PAUSADA (não destruída); ao voltar,
 * é RETOMADA. Ela só é destruída quando não vai ser reutilizada:
 *  - a chave mudou: qualidade, movimento reduzido, elementos desbloqueados ou estado do baú;
 *  - o aplicativo ficou mais de 5 minutos fora da tela (segundo plano);
 *  - o navegador ou o sistema derrubou o contexto WebGL (por exemplo, por falta de memória);
 *  - o jogador saiu da conta.
 * Este arquivo não importa o Three.js: o módulo 3D continua carregado sob demanda.
 */

/** O que o registro precisa saber da cena (implementado por createCamp em character3d/acampamento). */
export interface CentralRegistrada {
  pausar(): void
  dispose(opcoes?: { perderContexto?: boolean }): void
  readonly pronta: boolean
  readonly pausada: boolean
}

export const FORA_DA_TELA_MS = 5 * 60 * 1000

export type MotivoDestruicao = 'chave' | 'segundo-plano' | 'contexto-perdido' | 'saiu-da-conta' | 'qualidade'

interface Registro {
  chave: string
  cena: CentralRegistrada
  canvas: HTMLCanvasElement | null
  aoPerderContexto: (() => void) | null
}

let atual: Registro | null = null
const contagem = { criadas: 0, reaproveitadas: 0, destruidas: 0, ultimoMotivo: null as MotivoDestruicao | null }

/** Chave da cena: o que exige reconstruir o cenário. */
export function chaveDaCentral(qualidade: string, reduzido: boolean, elementos: string[], bauPronto: boolean) {
  return `${qualidade}|${reduzido ? 'reduzido' : 'normal'}|${elementos.join(',')}|${bauPronto ? 'bau' : 'sem-bau'}`
}

/** A cena guardada serve para esta chave e já tem o personagem (a volta não mostra "Montando…"). */
export function centralPronta(chave: string) {
  return Boolean(atual && atual.chave === chave && atual.cena.pronta)
}

/** Devolve a cena guardada se ela serve para esta chave; se a chave mudou, destrói a antiga. */
export function centralGuardada<T extends CentralRegistrada>(chave: string): T | null {
  if (!atual) return null
  if (atual.chave === chave) {
    contagem.reaproveitadas++
    return atual.cena as T
  }
  destruirCentral('chave')
  return null
}

/** Guarda a cena recém-criada (substitui e destrói qualquer outra). */
export function guardarCentral(chave: string, cena: CentralRegistrada, canvas: HTMLCanvasElement | null) {
  if (atual && atual.cena !== cena) destruirCentral('chave')
  const reg: Registro = { chave, cena, canvas, aoPerderContexto: null }
  // o navegador ou o sistema pode derrubar o contexto (memória baixa): a cena não volta mais
  // a desenhar, então é destruída e recriada na próxima visita
  if (canvas) {
    reg.aoPerderContexto = () => {
      if (atual === reg) destruirCentral('contexto-perdido')
    }
    canvas.addEventListener('webglcontextlost', reg.aoPerderContexto)
  }
  atual = reg
  contagem.criadas++
  instalarVigias()
}

/**
 * Destrói a cena guardada. Com o aplicativo fora da tela, a GPU é liberada na hora (a perda forçada
 * do contexto bloqueia a página, mas ninguém está vendo); com ele na tela, nunca: o contexto some
 * quando o coletor de lixo o recolher, sem travar a navegação.
 */
export function destruirCentral(motivo: MotivoDestruicao) {
  const reg = atual
  if (!reg) return
  atual = null
  if (reg.canvas && reg.aoPerderContexto) reg.canvas.removeEventListener('webglcontextlost', reg.aoPerderContexto)
  const foraDaTela = typeof document !== 'undefined' && document.visibilityState === 'hidden'
  reg.cena.dispose({ perderContexto: foraDaTela && motivo !== 'contexto-perdido' })
  contagem.destruidas++
  contagem.ultimoMotivo = motivo
}

/** Qualidade ou movimento reduzido mudaram (Configurações): a cena guardada não serve mais. */
export function invalidarSeOutraQualidade(qualidade: string, reduzido: boolean) {
  if (atual && !atual.chave.startsWith(`${qualidade}|${reduzido ? 'reduzido' : 'normal'}|`)) destruirCentral('qualidade')
}

/** Para diagnóstico e testes. */
export function estadoDaCentral() {
  return { existe: Boolean(atual), chave: atual?.chave ?? null, pausada: atual?.cena.pausada ?? null, ...contagem }
}

/* ---------------- vigias (instalados uma vez, quando a primeira cena é criada) ---------------- */

let vigiasInstalados = false
let foraDesde: number | null = null
let temporizador: ReturnType<typeof setTimeout> | null = null

function aoMudarVisibilidade() {
  if (document.visibilityState === 'hidden') {
    foraDesde = Date.now()
    if (temporizador) clearTimeout(temporizador)
    // no Android o processo pode ser congelado em segundo plano e o temporizador atrasar:
    // por isso a volta também confere o tempo fora (abaixo)
    temporizador = setTimeout(() => {
      temporizador = null
      if (document.visibilityState === 'hidden') destruirCentral('segundo-plano')
    }, FORA_DA_TELA_MS)
    return
  }
  if (temporizador) clearTimeout(temporizador)
  temporizador = null
  const ficouFora = foraDesde !== null && Date.now() - foraDesde >= FORA_DA_TELA_MS
  foraDesde = null
  // na volta, só destrói se a cena não estiver na tela (se estiver, destruir faria a Central piscar)
  if (ficouFora && atual?.cena.pausada) destruirCentral('segundo-plano')
}

function instalarVigias() {
  if (vigiasInstalados || typeof document === 'undefined') return
  vigiasInstalados = true
  document.addEventListener('visibilitychange', aoMudarVisibilidade)
}

/** Só para testes: volta ao estado inicial. */
export function reiniciarCicloParaTestes() {
  if (atual) destruirCentral('chave')
  contagem.criadas = contagem.reaproveitadas = contagem.destruidas = 0
  contagem.ultimoMotivo = null
  if (vigiasInstalados) document.removeEventListener('visibilitychange', aoMudarVisibilidade)
  vigiasInstalados = false
  foraDesde = null
  if (temporizador) clearTimeout(temporizador)
  temporizador = null
}
