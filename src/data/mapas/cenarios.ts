import type { Zona } from '../../components/map/aventura/Cena'

/*
 * CENÁRIOS DOS MAPAS DE AVENTURA
 * Cada trecho do mapa é dividido em regiões (zonas) pelos acontecimentos:
 * cores do chão, marcos temáticos (arca, torre, tendas, pirâmides) e vegetação.
 * As zonas são definidas pela ordem das FASES (1, 2, 3...); os baús ficam na
 * região da fase anterior. Para um mundo sem cenário próprio, usa-se o genérico.
 */

/** Zona descrita por número de fase (1 = primeira fase do mundo). */
export interface ZonaPorFase extends Omit<Zona, 'de' | 'ate'> {
  fases: [number, number]
}

const VEG_VERDE = ['arvore', 'arvore', 'arbusto', 'flores', 'pedras'] as Zona['vegetacao']

export const CENARIO_MUNDO: Record<string, ZonaPorFase[]> = {
  'mundo-genesis': [
    { fases: [1, 2], nome: 'A criação', chao: ['#bfe67a', '#7fc451'], marcos: [{ tipo: 'arvore-fruto', escala: 1.15 }, { tipo: 'flores' }, { tipo: 'flores' }, { tipo: 'ovelhas', escala: 0.8 }], agua: 'lago', vegetacao: VEG_VERDE, densidade: 3.6 },
    { fases: [3, 4], nome: 'O jardim do Éden', chao: ['#9fd862', '#4f9e3c'], marcos: [{ tipo: 'arvore-fruto', escala: 1.25 }, { tipo: 'arvore-fruto' }, { tipo: 'oliveira' }], agua: 'cachoeira', vegetacao: ['arvore', 'arvore-fruto', 'arbusto', 'flores'], densidade: 4 },
    { fases: [5, 5], nome: 'Caim e Abel', chao: ['#d6df86', '#a9bf5a'], marcos: [{ tipo: 'altar' }, { tipo: 'ovelhas' }, { tipo: 'trigo' }, { tipo: 'trigo' }], vegetacao: ['trigo', 'arbusto', 'pedras'], densidade: 3 },
    { fases: [6, 10], nome: 'Noé e o dilúvio', chao: ['#a6d98a', '#5c9f6e'], marcos: [{ tipo: 'arca', escala: 1.05 }, { tipo: 'arco-iris', escala: 0.8 }, { tipo: 'pomba', onde: 'ceu' }, { tipo: 'rocha-grande' }], agua: 'cachoeira', vegetacao: ['arvore', 'pedras', 'arbusto', 'oliveira'], densidade: 3 },
    { fases: [11, 11], nome: 'A torre de Babel', chao: ['#e6cf94', '#c9a868'], marcos: [{ tipo: 'torre-babel', escala: 1 }, { tipo: 'ruina' }, { tipo: 'casa-pedra' }], vegetacao: ['pedras', 'palmeira', 'arbusto'], densidade: 2.4 },
    { fases: [12, 14], nome: 'Abraão', chao: ['#d3d88e', '#a7b45e'], marcos: [{ tipo: 'tenda' }, { tipo: 'tenda', escala: 0.85 }, { tipo: 'camelo' }, { tipo: 'altar' }, { tipo: 'oliveira', escala: 1.2 }], vegetacao: ['oliveira', 'arbusto', 'pedras', 'palmeira'], densidade: 3 },
    { fases: [15, 18], nome: 'Isaque e Jacó', chao: ['#b9df7e', '#79b553'], marcos: [{ tipo: 'poco' }, { tipo: 'pilar-betel' }, { tipo: 'ovelhas' }, { tipo: 'tenda' }], agua: 'lago', vegetacao: ['arvore', 'oliveira', 'arbusto', 'flores', 'pedras'], densidade: 3.4 },
    { fases: [19, 20], nome: 'José no Egito', chao: ['#f3dc9c', '#e0bb6c'], marcos: [{ tipo: 'piramide', onde: 'topo' }, { tipo: 'celeiro' }, { tipo: 'casa-pedra' }, { tipo: 'palmeira' }], agua: 'lago', vegetacao: ['palmeira', 'palmeira', 'pedras'], densidade: 2.6 },
  ],
  // Êxodo: o Nilo, Midiã, o Egito das pragas, o mar e o Sinai
  'mundo-exodo': [
    { fases: [1, 1], nome: 'O rio Nilo', chao: ['#cfe08e', '#9cbf5e'], marcos: [{ tipo: 'cesto-juncos' }, { tipo: 'juncos' }, { tipo: 'piramide', onde: 'topo' }, { tipo: 'palmeira' }], agua: 'lago', vegetacao: ['palmeira', 'juncos', 'arbusto', 'pedras'], densidade: 3 },
    { fases: [2, 2], nome: 'O deserto de Midiã', chao: ['#ecd496', '#c9a868'], marcos: [{ tipo: 'sarca', escala: 1.2 }, { tipo: 'ovelhas' }, { tipo: 'rocha-grande' }, { tipo: 'tenda' }], vegetacao: ['pedras', 'arbusto', 'palmeira'], densidade: 2.6 },
    { fases: [3, 3], nome: 'As pragas no Egito', chao: ['#f0d898', '#d6b06a'], marcos: [{ tipo: 'porta-pascoa' }, { tipo: 'obelisco' }, { tipo: 'casa-pedra' }, { tipo: 'piramide', onde: 'topo' }], vegetacao: ['palmeira', 'pedras'], densidade: 2.4 },
    { fases: [4, 4], nome: 'O mar e o monte Sinai', chao: ['#e2c98c', '#b99a62'], marcos: [{ tipo: 'mar-aberto', escala: 1.05 }, { tipo: 'monte-sinai', onde: 'topo' }, { tipo: 'tabuas' }, { tipo: 'coluna-fogo' }], agua: 'lago', vegetacao: ['pedras', 'palmeira', 'arbusto'], densidade: 2.4 },
    { fases: [5, 5], nome: 'A aliança ao pé do monte', chao: ['#e8d29a', '#c2a468'], marcos: [{ tipo: 'monte-sinai', onde: 'topo' }, { tipo: 'pedra-inscricao' }, { tipo: 'altar' }, { tipo: 'pergaminhos' }], vegetacao: ['pedras', 'arbusto', 'palmeira'], densidade: 2.4 },
    { fases: [6, 6], nome: 'Renovação da aliança', chao: ['#e2c98c', '#b99a62'], marcos: [{ tipo: 'monte-sinai', onde: 'topo' }, { tipo: 'tabuas' }, { tipo: 'braseiro' }, { tipo: 'tenda' }], vegetacao: ['pedras', 'arbusto'], densidade: 2.4 },
    { fases: [7, 7], nome: 'O tabernáculo no acampamento', chao: ['#ecd496', '#c9a868'], marcos: [{ tipo: 'tenda', escala: 1.3 }, { tipo: 'altar' }, { tipo: 'braseiro' }, { tipo: 'coluna-fogo' }], vegetacao: ['palmeira', 'arbusto', 'pedras'], densidade: 2.6 },
    // Levítico: o acampamento ao redor do tabernáculo
    { fases: [8, 8], nome: 'As ofertas no altar', chao: ['#ecd496', '#c9a868'], marcos: [{ tipo: 'tenda', escala: 1.3 }, { tipo: 'altar' }, { tipo: 'braseiro' }, { tipo: 'ovelhas' }], vegetacao: ['palmeira', 'arbusto', 'pedras'], densidade: 2.6 },
    { fases: [9, 9], nome: 'Consagração dos sacerdotes', chao: ['#e8d29a', '#c2a468'], marcos: [{ tipo: 'tenda', escala: 1.2 }, { tipo: 'braseiro' }, { tipo: 'pergaminhos' }, { tipo: 'coluna-fogo' }], vegetacao: ['arbusto', 'pedras', 'palmeira'], densidade: 2.4 },
    { fases: [10, 10], nome: 'Cuidado e pureza', chao: ['#e2d8a0', '#b8ac6c'], marcos: [{ tipo: 'tenda' }, { tipo: 'tenda', escala: 0.85 }, { tipo: 'poco' }, { tipo: 'ovelhas' }], vegetacao: ['arbusto', 'flores', 'pedras'], densidade: 2.6 },
    { fases: [11, 11], nome: 'Dia da Expiação', chao: ['#e2c98c', '#b99a62'], marcos: [{ tipo: 'tenda', escala: 1.3 }, { tipo: 'altar' }, { tipo: 'braseiro' }, { tipo: 'pedra-inscricao' }], vegetacao: ['pedras', 'arbusto'], densidade: 2.2 },
    { fases: [12, 12], nome: 'Santidade no acampamento', chao: ['#dcd898', '#aeb468'], marcos: [{ tipo: 'tenda' }, { tipo: 'trigo' }, { tipo: 'oliveira', escala: 1.1 }, { tipo: 'ovelhas' }], vegetacao: ['trigo', 'arbusto', 'flores'], densidade: 2.8 },
    { fases: [13, 13], nome: 'Festas e cabanas', chao: ['#e6d49a', '#c4ac66'], marcos: [{ tipo: 'tenda' }, { tipo: 'tenda', escala: 0.9 }, { tipo: 'palmeira' }, { tipo: 'braseiro' }], vegetacao: ['palmeira', 'flores', 'arbusto'], densidade: 2.8 },
    { fases: [14, 14], nome: 'Jubileu e liberdade', chao: ['#d8dc96', '#a4b45e'], marcos: [{ tipo: 'trigo' }, { tipo: 'oliveira', escala: 1.2 }, { tipo: 'tenda' }, { tipo: 'pedra-inscricao' }], vegetacao: ['trigo', 'oliveira', 'flores', 'arbusto'], densidade: 3 },
    // Números: do Sinai às planícies de Moabe
    { fases: [15, 15], nome: 'O acampamento organizado', chao: ['#ecd496', '#c9a868'], marcos: [{ tipo: 'tenda', escala: 1.3 }, { tipo: 'tenda' }, { tipo: 'tenda', escala: 0.85 }, { tipo: 'coluna-fogo' }], vegetacao: ['palmeira', 'arbusto', 'pedras'], densidade: 2.8 },
    { fases: [16, 16], nome: 'Partida do Sinai', chao: ['#e8d29a', '#c2a468'], marcos: [{ tipo: 'monte-sinai', onde: 'topo' }, { tipo: 'coluna-fogo' }, { tipo: 'camelo' }, { tipo: 'tenda' }], vegetacao: ['pedras', 'arbusto', 'palmeira'], densidade: 2.6 },
    { fases: [17, 17], nome: 'Cades e os espias', chao: ['#dcd898', '#aeb468'], marcos: [{ tipo: 'tenda' }, { tipo: 'oliveira', escala: 1.1 }, { tipo: 'poco' }, { tipo: 'rocha-grande' }], vegetacao: ['oliveira', 'arbusto', 'flores'], densidade: 2.8 },
    { fases: [18, 18], nome: 'A vara que floresceu', chao: ['#e2c98c', '#b99a62'], marcos: [{ tipo: 'tenda', escala: 1.2 }, { tipo: 'altar' }, { tipo: 'braseiro' }, { tipo: 'pedra-inscricao' }], vegetacao: ['pedras', 'arbusto'], densidade: 2.4 },
    { fases: [19, 19], nome: 'Serpente de bronze', chao: ['#e6cf94', '#c9a868'], marcos: [{ tipo: 'rocha-grande', escala: 1.2 }, { tipo: 'tenda' }, { tipo: 'poco' }, { tipo: 'palmeira' }], vegetacao: ['pedras', 'palmeira', 'arbusto'], densidade: 2.6 },
    { fases: [20, 20], nome: 'Planícies de Moabe', chao: ['#d8dc96', '#a4b45e'], marcos: [{ tipo: 'tenda' }, { tipo: 'tenda', escala: 0.9 }, { tipo: 'oliveira' }, { tipo: 'ovelhas' }], vegetacao: ['oliveira', 'flores', 'arbusto'], densidade: 3 },
    { fases: [21, 21], nome: 'Nova geração', chao: ['#e2d8a0', '#b8ac6c'], marcos: [{ tipo: 'tenda', escala: 1.2 }, { tipo: 'pergaminhos' }, { tipo: 'ovelhas' }, { tipo: 'poco' }], vegetacao: ['arbusto', 'flores', 'pedras'], densidade: 2.8 },
    { fases: [22, 22], nome: 'Diante do Jordão', chao: ['#cfe08e', '#9cbf5e'], marcos: [{ tipo: 'tenda' }, { tipo: 'oliveira', escala: 1.2 }, { tipo: 'camelo' }, { tipo: 'pedra-inscricao' }], agua: 'lago', vegetacao: ['oliveira', 'palmeira', 'flores'], densidade: 3 },
    // Deuteronômio: os discursos de Moisés diante do Jordão
    { fases: [23, 23], nome: 'Lembrar o caminho', chao: ['#e8d29a', '#c2a468'], marcos: [{ tipo: 'tenda' }, { tipo: 'pergaminhos' }, { tipo: 'pedra-inscricao' }, { tipo: 'camelo' }], vegetacao: ['pedras', 'arbusto', 'palmeira'], densidade: 2.6 },
    { fases: [24, 24], nome: 'Amar ao Senhor', chao: ['#e2c98c', '#b99a62'], marcos: [{ tipo: 'tabuas' }, { tipo: 'tenda' }, { tipo: 'braseiro' }, { tipo: 'pergaminhos' }], vegetacao: ['pedras', 'arbusto'], densidade: 2.4 },
    { fases: [25, 25], nome: 'Adoração e justiça', chao: ['#ecd496', '#c9a868'], marcos: [{ tipo: 'altar' }, { tipo: 'tenda' }, { tipo: 'trigo' }, { tipo: 'ovelhas' }], vegetacao: ['trigo', 'arbusto', 'palmeira'], densidade: 2.8 },
    { fases: [26, 26], nome: 'Liderança sob a lei', chao: ['#e2d8a0', '#b8ac6c'], marcos: [{ tipo: 'pergaminhos' }, { tipo: 'pedra-inscricao' }, { tipo: 'tenda' }, { tipo: 'oliveira' }], vegetacao: ['oliveira', 'arbusto', 'pedras'], densidade: 2.6 },
    { fases: [27, 27], nome: 'Vida em comunidade', chao: ['#dcd898', '#aeb468'], marcos: [{ tipo: 'trigo' }, { tipo: 'oliveira', escala: 1.1 }, { tipo: 'tenda' }, { tipo: 'ovelhas' }], vegetacao: ['trigo', 'oliveira', 'flores'], densidade: 3 },
    { fases: [28, 28], nome: 'Gerizim e Ebal', chao: ['#d8dc96', '#a4b45e'], marcos: [{ tipo: 'rocha-grande', escala: 1.2 }, { tipo: 'pedra-inscricao' }, { tipo: 'altar' }, { tipo: 'oliveira' }], vegetacao: ['oliveira', 'flores', 'arbusto'], densidade: 2.8 },
    { fases: [29, 29], nome: 'Monte Nebo', chao: ['#cfe08e', '#9cbf5e'], marcos: [{ tipo: 'rocha-grande', escala: 1.3 }, { tipo: 'tenda' }, { tipo: 'pergaminhos' }, { tipo: 'oliveira', escala: 1.2 }], agua: 'lago', vegetacao: ['oliveira', 'palmeira', 'flores'], densidade: 3 },
  ],
}

/** Cenário genérico (mundos ainda sem cenário próprio), pelos elementos do mundo. */
export function cenarioGenerico(fases: number): ZonaPorFase[] {
  const meio = Math.max(1, Math.ceil(fases / 2))
  return [
    { fases: [1, meio], nome: 'Deserto', chao: ['#f1d898', '#d9b26a'], marcos: [{ tipo: 'piramide', onde: 'topo' }, { tipo: 'palmeira' }, { tipo: 'tenda' }], agua: 'lago', vegetacao: ['palmeira', 'pedras', 'arbusto'], densidade: 2.6 },
    { fases: [meio + 1, Math.max(meio + 1, fases)], nome: 'Monte', chao: ['#e2c98c', '#b99a62'], marcos: [{ tipo: 'rocha-grande', escala: 1.3 }, { tipo: 'tenda' }, { tipo: 'altar' }], vegetacao: ['pedras', 'palmeira', 'arbusto'], densidade: 2.4 },
  ]
}

/**
 * Regiões do mapa do Modo Quiz — CAMINHO DOS ESCRIBAS: escolas antigas, torres
 * de biblioteca, cavernas com jarros de pergaminhos, estandartes azuis e lajes
 * de pedra. Chão de pedra e areia com sombras frias (azul profundo como cor de
 * identidade, ouro e terracota como complemento). Os nomes das regiões e a
 * ordem dos desafios não mudaram.
 */

export const CENARIO_QUIZ: Record<string, ZonaPorFase[]> = {
  vale: [
    { fases: [1, 2], nome: 'Vale dos iniciantes', chao: ['#bfe67a', '#7fc451'], marcos: [{ tipo: 'arvore-fruto', escala: 1.15 }, { tipo: 'flores' }, { tipo: 'ovelhas', escala: 0.8 }], agua: 'lago', vegetacao: VEG_VERDE, densidade: 3.6 },
    { fases: [3, 4], nome: 'Jardim dos enigmas', chao: ['#9fd862', '#4f9e3c'], marcos: [{ tipo: 'arvore-fruto', escala: 1.25 }, { tipo: 'oliveira' }], agua: 'cachoeira', vegetacao: ['arvore', 'arvore-fruto', 'arbusto', 'flores'], densidade: 4 },
    { fases: [5, 6], nome: 'Colina das perguntas', chao: ['#b9df7e', '#79b553'], marcos: [{ tipo: 'poco' }, { tipo: 'tenda' }, { tipo: 'oliveira', escala: 1.2 }], agua: 'lago', vegetacao: VEG_VERDE, densidade: 3.4 },
  ],
  planicie: [
    { fases: [1, 3], nome: 'Campos do saber', chao: ['#d3d88e', '#a7b45e'], marcos: [{ tipo: 'tenda' }, { tipo: 'altar' }, { tipo: 'oliveira', escala: 1.2 }], vegetacao: ['oliveira', 'arbusto', 'flores', 'palmeira'], densidade: 3 },
    { fases: [4, 6], nome: 'Planície das tendas', chao: ['#b9df7e', '#79b553'], marcos: [{ tipo: 'tenda', escala: 1.2 }, { tipo: 'poco' }, { tipo: 'ovelhas' }], agua: 'lago', vegetacao: VEG_VERDE, densidade: 3.4 },
  ],
  montanhas: [
    { fases: [1, 3], nome: 'Trilha dos sábios', chao: ['#a6d98a', '#5c9f6e'], marcos: [{ tipo: 'rocha-grande', escala: 1.2 }, { tipo: 'oliveira' }, { tipo: 'tenda' }], agua: 'cachoeira', vegetacao: ['arvore', 'pedras', 'arbusto', 'oliveira'], densidade: 3 },
    { fases: [4, 6], nome: 'Monte das respostas', chao: ['#9fd862', '#4f9e3c'], marcos: [{ tipo: 'arvore-fruto' }, { tipo: 'altar' }, { tipo: 'pergaminhos' }], vegetacao: ['arvore', 'arbusto', 'flores'], densidade: 3.4 },
  ],
  torre: [
    { fases: [1, 3], nome: 'Subida dos especialistas', chao: ['#d6df86', '#a9bf5a'], marcos: [{ tipo: 'pilar-betel' }, { tipo: 'oliveira' }, { tipo: 'tenda' }], vegetacao: ['oliveira', 'arbusto', 'flores'], densidade: 3 },
    { fases: [4, 6], nome: 'Alto da torre', chao: ['#bfe67a', '#7fc451'], marcos: [{ tipo: 'arvore-fruto', escala: 1.2 }, { tipo: 'poco' }, { tipo: 'flores' }], agua: 'lago', vegetacao: VEG_VERDE, densidade: 3.6 },
  ],
}

/**
 * Converte zonas por fase em zonas por índice de nó (o mapa tem baús entre as
 * fases). `fasesDosNos[i]` é o número da fase do nó i (baús herdam a anterior).
 */
export function zonasPorNo(zonas: ZonaPorFase[], fasesDosNos: number[]): Zona[] {
  return zonas
    .map(({ fases: [a, b], ...z }) => {
      const de = fasesDosNos.findIndex((f) => f >= a)
      let ate = -1
      fasesDosNos.forEach((f, i) => { if (f <= b) ate = i })
      return { ...z, de, ate }
    })
    .filter((z) => z.de >= 0 && z.ate >= z.de)
    .map((z, i, arr) => ({ ...z, de: i === 0 ? 0 : arr[i - 1].ate + 1, ate: i === arr.length - 1 ? fasesDosNos.length - 1 : z.ate }))
}

/** Cenário de fundo de uma partida: as cores e os marcos da região. */
export interface CenarioPartida {
  nome: string
  chao: [string, string]
  marcos: Zona['marcos']
  vegetacao: Zona['vegetacao']
  agua?: Zona['agua']
  /** Céu próprio (alto, meio e horizonte); sem ele, o céu claro do acampamento. */
  ceu?: [string, string, string]
  /** Identidade visual da moldura (o Modo Quiz é o Caminho dos Escribas). */
  identidade?: 'escribas'
}

/** Céu do Caminho dos Escribas: azul profundo que clareia em dourado no horizonte. */
export const CEU_ESCRIBAS: [string, string, string] = ['#1d3566', '#5b80bd', '#f3e2b8']

const PARA_PARTIDA = (z: ZonaPorFase): CenarioPartida => ({ nome: z.nome ?? '', chao: z.chao, marcos: z.marcos, vegetacao: z.vegetacao, agua: z.agua })

/**
 * Sala de Estudos (Biblioteca): paisagem aprovada, mantida exatamente como era
 * (não acompanha a identidade nova do Quiz).
 */
export const CENARIO_BIBLIOTECA: CenarioPartida = { nome: 'Biblioteca antiga', chao: ['#e3d4a2', '#c2ab76'], marcos: [{ tipo: 'biblioteca', onde: 'topo' }, { tipo: 'portal' }, { tipo: 'livros' }, { tipo: 'braseiro' }], vegetacao: ['palmeira', 'pedras', 'arbusto'], agua: 'cachoeira' }

/** Região do mapa do Modo História em que fica a fase (n = posição da fase no mundo, a partir de 1). */
export function cenarioDaFaseNoMundo(mundoId: string, n: number, totalFases: number): CenarioPartida {
  const zonas = CENARIO_MUNDO[mundoId] ?? cenarioGenerico(totalFases)
  return PARA_PARTIDA(zonas.find((z) => n >= z.fases[0] && n <= z.fases[1]) ?? zonas[0])
}

/** Região do mapa do Modo Quiz em que fica o desafio (n a partir de 1). */
export function cenarioDoDesafio(regiaoId: string, n: number): CenarioPartida {
  const zonas = CENARIO_QUIZ[regiaoId] ?? CENARIO_QUIZ.vale
  return PARA_PARTIDA(zonas.find((z) => n >= z.fases[0] && n <= z.fases[1]) ?? zonas[0])
}

/** Paisagens das telas do jogo (moldura de aventura). */
export type PaginaComCenario = 'biblioteca' | 'conquistas' | 'perfil' | 'estatisticas' | 'ranking' | 'guardaRoupa' | 'configuracoes' | 'sobre' | 'linhaDoTempo' | 'livros' | 'entrada'

export const CENARIO_PAGINAS: Record<PaginaComCenario, CenarioPartida> = {
  biblioteca: CENARIO_BIBLIOTECA,
  conquistas: { nome: 'Salão das conquistas', chao: ['#e6cf94', '#c9a868'], marcos: [{ tipo: 'templo' }, { tipo: 'obelisco' }, { tipo: 'braseiro' }, { tipo: 'pergaminho-pedestal' }], vegetacao: ['palmeira', 'pedras', 'oliveira'] },
  perfil: { nome: 'Acampamento', chao: ['#cfe08e', '#9cbf5e'], marcos: [{ tipo: 'tenda' }, { tipo: 'tenda' }, { tipo: 'braseiro' }, { tipo: 'ovelhas' }], vegetacao: ['oliveira', 'arbusto', 'flores'] },
  // tenda do personagem: o mesmo acampamento, visto de outro ângulo
  estatisticas: { nome: 'Tenda do personagem', chao: ['#d6df86', '#a9bf5a'], marcos: [{ tipo: 'tenda' }, { tipo: 'pedra-inscricao' }, { tipo: 'braseiro' }, { tipo: 'camelo' }], vegetacao: ['oliveira', 'arbusto', 'pedras'] },
  ranking: { nome: 'Campo dos recordes', chao: ['#e6cf94', '#c9a868'], marcos: [{ tipo: 'obelisco' }, { tipo: 'tenda' }, { tipo: 'braseiro' }, { tipo: 'obelisco' }], vegetacao: ['palmeira', 'pedras', 'arbusto'] },
  guardaRoupa: { nome: 'Tenda das vestes', chao: ['#cfe08e', '#9cbf5e'], marcos: [{ tipo: 'tenda' }, { tipo: 'camelo' }, { tipo: 'tenda' }, { tipo: 'flores' }], vegetacao: ['oliveira', 'flores', 'arbusto'] },
  configuracoes: { nome: 'Acampamento ao entardecer', chao: ['#c9d68a', '#93a95c'], marcos: [{ tipo: 'tenda' }, { tipo: 'poco' }, { tipo: 'braseiro' }, { tipo: 'pedras' }], vegetacao: ['oliveira', 'arbusto', 'pedras'] },
  sobre: { nome: 'Pedra das memórias', chao: ['#d6df86', '#a9bf5a'], marcos: [{ tipo: 'pedra-inscricao' }, { tipo: 'oliveira' }, { tipo: 'tenda' }, { tipo: 'flores' }], vegetacao: ['oliveira', 'flores', 'arbusto'] },
  linhaDoTempo: { nome: 'Galeria do tempo', chao: ['#e3d4a2', '#c2ab76'], marcos: [{ tipo: 'ampulheta' }, { tipo: 'pedra-inscricao' }, { tipo: 'livros' }, { tipo: 'obelisco' }], vegetacao: ['palmeira', 'pedras', 'oliveira'] },
  // trilha da jornada (Modo História): tendas, altar e o caminho entre as colinas
  livros: { nome: 'Trilha da jornada', chao: ['#d3d88e', '#a7b45e'], marcos: [{ tipo: 'tenda' }, { tipo: 'altar' }, { tipo: 'oliveira', escala: 1.2 }, { tipo: 'camelo' }], vegetacao: ['oliveira', 'arbusto', 'pedras', 'palmeira'] },
  // entrada no jogo: o vale claro diante do acampamento
  entrada: { nome: 'Vale do acampamento', chao: ['#bfe67a', '#7fc451'], marcos: [{ tipo: 'tenda', escala: 1.1 }, { tipo: 'oliveira', escala: 1.2 }, { tipo: 'ovelhas' }, { tipo: 'flores' }], agua: 'lago', vegetacao: ['arvore', 'flores', 'arbusto'] },
}

/** Caminho dos Escribas (Modo Quiz): paisagem das telas e partidas do quiz fora do mapa (treino, diário, revisão). */
export const CENARIO_ESCRIBAS: CenarioPartida = PARA_PARTIDA(CENARIO_QUIZ.vale[2])
