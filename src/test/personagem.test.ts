import { describe, expect, it } from 'vitest'
import type { AnswerResult, CharacterConfig, Progress } from '../types'
import { ITEMS, getItem } from '../data/character/items'
import { BASES, newAppearance } from '../data/character/bases'
import { QUIZ_NODES, QUIZ_REGIONS } from '../data/quiz/regions'
import { QUESTIONS } from '../data/questions'
import { equipItem, isItemUnlocked, meetsRequirement, syncUnlockedItems, unequipItem } from '../services/game/items'
import { isQuizNodeUnlocked, isQuizRegionUnlocked, quizAvatarNode, quizNodeState } from '../services/game/quizMap'
import { applyMatch } from '../services/game/engine'
import { summarizeMatch } from '../services/game/scoring'
import { filteredPool } from '../services/game/freeModes'
import { emptyProgress, migrateCharacter, migrateProgress } from '../services/storage/repositories'
import { MemoryStore } from '../services/storage/keyValueStore'
import { STORAGE_PREFIX } from '../services/storage/repositories'
import { createLocalServices } from '../services'
import { QUIZ_MIN_QUESTIONS } from '../pages/quiz/QuizChallenge'

const done = (p: Progress, ids: string[]): Progress => ({
  ...p,
  quiz: { nodes: Object.fromEntries(ids.map((id) => [id, { completed: true, bestStars: 3, bestScore: 50, attempts: 1 }])) },
})

describe('itens do personagem', () => {
  it('ids únicos, todas as bases usam apenas itens iniciais e existentes', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length)
    for (const b of BASES) {
      const a = newAppearance(b.id, 'Ana')
      const ids = [a.equipped.tunica, a.equipped.manto, a.equipped.calcado, a.equipped.cinto, ...a.equipped.acessorios].filter(Boolean) as string[]
      for (const id of ids) expect(getItem(id)?.unlock.kind, `${b.id}: ${id}`).toBe('inicial')
    }
  })

  it('itens bloqueados exigem progresso real e nunca dinheiro', () => {
    const p = emptyProgress()
    const locked = ITEMS.filter((i) => i.unlock.kind !== 'inicial')
    expect(locked.length).toBeGreaterThan(10)
    for (const i of locked) expect(isItemUnlocked(i, p), i.id).toBe(false)
    expect(meetsRequirement({ kind: 'nivel', value: 2 }, { ...p, xp: 100000 })).toBe(true)
  })

  it('desbloqueio registra o item uma vez, sem tela de recompensa nesta versão', () => {
    const p = { ...emptyProgress(), xp: 100000 }
    const first = syncUnlockedItems(p)
    expect(first.newItems).toContain('manto-azul')
    expect(first.progress.items.unlocked['manto-azul']).toBeTruthy()
    // personagem travado sem troca de roupa: nada entra na fila da tela de recompensa
    expect(first.progress.items.unseen).toEqual([])
    const again = syncUnlockedItems(first.progress)
    expect(again.newItems).toEqual([])
  })

  it('equipar respeita o encaixe; túnica e calçado não podem ser retirados', () => {
    const a = newAppearance('viajante', 'Ana')
    const b = equipItem(a, 'manto-azul')
    expect(b.equipped.manto).toBe('manto-azul')
    expect(unequipItem(b, 'manto-azul').equipped.manto).toBeNull()
    expect(unequipItem(b, b.equipped.tunica).equipped.tunica).toBe(b.equipped.tunica)
    const hands = ITEMS.filter((i) => i.slot === 'acessorio' && i.place === 'mao').map((i) => i.id)
    const c = equipItem(equipItem(a, hands[0]), hands[1])
    expect(c.equipped.acessorios.filter((id) => hands.includes(id))).toEqual([hands[1]])
  })
})

describe('migração sem perder progresso', () => {
  it('personagem da v0.3 vira o personagem fixo, com o visual padrão', () => {
    const old: CharacterConfig = { name: 'Davi', archetype: 'pastora', skin: 3, hair: 'tranca', hairColor: 2, outfit: 'manto', outfitColor: 0, accessory: 'cajado' }
    const m = migrateCharacter(old)
    // as oito bases antigas viram as duas atuais (o id antigo fica guardado em baseOriginal)
    expect(m).toMatchObject({ version: 2, name: 'Davi', base: 'feminino', body: 'feminino', baseOriginal: 'pastora', skin: 2, hairStyle: 'longo', hairColor: 1 })
    expect(m.equipped).toEqual({ tunica: 'tunica-azul', manto: null, calcado: 'sandalias-simples', cinto: 'cinto-corda', acessorios: ['bolsa'] })
    expect(migrateCharacter(m)).toBe(m)
  })

  it('perfil e progresso antigos são carregados com o personagem e o XP intactos', () => {
    const store = new MemoryStore()
    const s = createLocalServices(store)
    const p = s.auth.createLocalProfile({ nickname: 'Davi', avatar: 'lamp', ageRange: '18mais' })
    const old: CharacterConfig = { name: 'Davi', archetype: 'viajante', skin: 1, hair: 'curto', hairColor: 1, outfit: 'viagem', outfitColor: 0, accessory: 'bolsa' }
    store.set(`${STORAGE_PREFIX}profile`, JSON.stringify({ ...p, character: old }))
    const legacy = { ...emptyProgress(), xp: 420 } as Partial<Progress>
    delete legacy.items
    delete legacy.quiz
    store.set(`${STORAGE_PREFIX}progress`, JSON.stringify(legacy))
    const again = createLocalServices(store)
    expect(again.auth.current()?.character).toMatchObject({ version: 2, name: 'Davi', equipped: { tunica: 'tunica-terra', manto: null, calcado: 'sandalias-simples', cinto: 'cinto-couro', acessorios: [] } })
    const prog = again.progress.load()
    expect(prog.xp).toBe(420)
    expect(prog.items).toEqual({ unlocked: {}, unseen: [] })
    expect(prog.quiz).toEqual({ nodes: {} })
    expect(migrateProgress(prog)).toEqual(prog)
  })
})

describe('mapa do Modo Quiz', () => {
  it('começa no primeiro desafio do vale; o resto está bloqueado', () => {
    const p = emptyProgress()
    expect(quizAvatarNode(p).id).toBe('vale-1')
    expect(quizNodeState('vale-2', p)).toBe('bloqueado')
    expect(isQuizRegionUnlocked('planicie', p)).toBe(false)
  })

  it('a região seguinte abre só com todos os desafios da anterior concluídos', () => {
    const vale = QUIZ_REGIONS[0].nodes.map((n) => n.id)
    const quase = done(emptyProgress(), vale.slice(0, -1))
    expect(isQuizRegionUnlocked('planicie', quase)).toBe(false)
    const tudo = done(emptyProgress(), vale)
    expect(isQuizRegionUnlocked('planicie', tudo)).toBe(true)
    expect(isQuizNodeUnlocked('planicie-1', tudo)).toBe(true)
    expect(isQuizNodeUnlocked('planicie-2', tudo)).toBe(false)
    // concluir a região libera o item da região
    expect(syncUnlockedItems(tudo).newItems).toContain('manto-viajante')
  })

  it('cada desafio tem perguntas suficientes no banco oficial', () => {
    for (const n of QUIZ_NODES) {
      const n2 = filteredPool(n.mode, QUESTIONS, { level: n.level, characterId: n.characterId, themeId: n.themeId }).length
      expect(n2, n.id).toBeGreaterThanOrEqual(QUIZ_MIN_QUESTIONS)
    }
  })

  it('primeira conclusão rende bônus; repetir conta como treino com limite', () => {
    const results: AnswerResult[] = Array.from({ length: 6 }, (_, i) => ({ questionId: `q${i}`, type: 'truefalse', correct: true, difficulty: 1, quality: 1, points: 10 }))
    const summary = summarizeMatch(results, 6)
    const input = { mode: 'quiz' as const, title: 'Vale', freeMode: 'verdadeiro-falso' as const, quizNodeId: 'vale-1', results, summary }
    const first = applyMatch(emptyProgress(), input, '2026-11-11')
    expect(first.xpGained).toBe(summary.score + 30)
    expect(first.progress.quiz.nodes['vale-1'].completed).toBe(true)
    const second = applyMatch(first.progress, input, '2026-11-11')
    expect(second.xpGained).toBeLessThan(first.xpGained)
    expect(second.firstClear).toBe(false)
  })
})

describe('aparência 3D (v0.5)', () => {
  it('perfis antigos ganham corpo e barba deduzidos, sem mudar o que já existia', async () => {
    const { bodyOf, beardOf, appearanceKey, resolveLook, DYES } = await import('../data/character/look')
    const pastora = newAppearance('pastora', 'Ana')
    expect(bodyOf(pastora)).toBe('feminino')
    expect(beardOf(pastora)).toBe('nenhuma')
    const escriba = newAppearance('escriba', 'Levi')
    expect(escriba.face).toBe('barba')
    expect(bodyOf(escriba)).toBe('masculino')
    expect(beardOf(escriba)).toBe('curta')
    // barba nunca aparece na estrutura feminina
    expect(beardOf({ ...escriba, body: 'feminino', beard: 'cheia' })).toBe('nenhuma')
    // o tingimento muda a cor usada pelos dois renderizadores e entra na identidade visual
    const dyed = { ...pastora, dyes: { tunica: 4 } }
    expect(resolveLook(dyed).tunic.color).toBe(DYES[4].color)
    expect(resolveLook(pastora).tunic.color).toBe(getItem('tunica-linho')!.color)
    expect(appearanceKey(dyed)).not.toBe(appearanceKey(pastora))
    expect(appearanceKey(pastora)).toMatch(/\|feminino\|nenhuma\|-\/-$/)
  })

  it('sem WebGL (ou com a opção 2D) o personagem é desenhado em 2D', async () => {
    const { resolveQuality } = await import('../character3d/quality')
    expect(resolveQuality('auto')).toBe('2d')
    expect(resolveQuality('alta')).toBe('2d')
    expect(resolveQuality('2d')).toBe('2d')
  })
})

describe('modelo 3D (GLB) e personalização', () => {
  it('cada item do jogo corresponde a uma peça do modelo e a aparência decide o que aparece', async () => {
    const { pecasVisiveis, PECAS_DO_MODELO: SO_ROUPAS, PECAS_DO_ROSTO } = await import('../character3d/heroi')
    const PECAS_DO_MODELO = [...SO_ROUPAS, ...PECAS_DO_ROSTO]
    const a = newAppearance('pastora', 'Ana')
    const v = pecasVisiveis(a)
    expect(v).toEqual(expect.arrayContaining(['Tunica_cima', 'Tunica_saia', 'Cabelo_tranca', 'Manto', 'Cinto_corda', 'Sandalia_simples', 'Acessorio_cajado', 'Sobrancelhas']))
    for (const n of v) expect(PECAS_DO_MODELO, n).toContain(n)
    // rosto: sobrancelhas marcantes no lugar das normais; sardas só no rosto com sardas
    expect(pecasVisiveis({ ...a, face: 'marcante' })).toContain('Sobrancelhas_marcantes')
    expect(pecasVisiveis({ ...a, face: 'marcante' })).not.toContain('Sobrancelhas')
    expect(pecasVisiveis({ ...a, face: 'sardas' })).toContain('Sardas')
    expect(pecasVisiveis(a)).not.toContain('Sardas')
    // todos os itens equipáveis têm uma peça visível no modelo
    for (const it of ITEMS) {
      const b = equipItem(newAppearance('viajante', 'Tobias'), it.id)
      const pecas = pecasVisiveis(b)
      for (const n of pecas) expect(PECAS_DO_MODELO, `${it.id} -> ${n}`).toContain(n)
    }
    // lenço cobre o cabelo; barba só na estrutura masculina
    expect(pecasVisiveis(equipItem(a, 'lenco')).some((n) => n.startsWith('Cabelo_'))).toBe(false)
    expect(pecasVisiveis({ ...a, beard: 'cheia' })).not.toContain('Barba_cheia')
    expect(pecasVisiveis({ ...newAppearance('peregrino', 'Jo'), beard: 'cheia' })).toContain('Barba_cheia')
  })

  it('o modelo GLB publicado contém todas as peças, as animações e as expressões', async () => {
    const { readFileSync, existsSync } = await import('node:fs')
    const { PECAS_DO_MODELO, PECAS_DO_ROSTO, REGIOES_ESTILIZADO } = await import('../character3d/heroi')
    for (const corpo of ['masculino', 'feminino']) {
      const f = `public/models/personagem/heroi-${corpo}.glb`
      expect(existsSync(f), f).toBe(true)
      const b = readFileSync(f)
      const n = b.readUInt32LE(12)
      const j = JSON.parse(b.subarray(20, 20 + n).toString('utf8'))
      const pecas = new Set(j.materials.map((m: { name: string }) => m.name.split('__')[1]))
      if (j.scenes[0].extras?.estilo === 'animacao') {
        // modelo estilizado (v0.8): regiões de cor com a cor de base gravada, e os acessórios de mão
        const mats = j.materials as { name: string; extras?: { base?: string } }[]
        for (const r of REGIOES_ESTILIZADO) {
          const m = mats.find((x) => x.name.split('__')[0] === r)
          expect(m, `${corpo}: região ${r}`).toBeTruthy()
          expect(m!.extras?.base, `${corpo}: base de ${r}`).toMatch(/^#[0-9a-f]{6}$/)
        }
        for (const p of ['Acessorio_cajado', 'Acessorio_pergaminho', 'Acessorio_lamparina', 'Acessorio_cesto', 'Acessorio_louros']) expect(pecas.has(p), `${corpo}: ${p}`).toBe(true)
      } else {
        // modelo modular (reformulação visual): o mesmo conjunto de peças nos dois corpos (barba só no masculino)
        expect(j.scenes[0].extras?.estilo, corpo).toBe('modular')
        const esperadas = [...PECAS_DO_MODELO, ...PECAS_DO_ROSTO].filter((p) => corpo === 'masculino' || !p.startsWith('Barba'))
        for (const p of esperadas) expect(pecas.has(p), `${corpo}: ${p}`).toBe(true)
        const pele = (j.materials as { name: string; extras?: { base?: string } }[]).find((m) => m.name.startsWith('Pele__'))
        expect(pele?.extras?.base, `${corpo}: cor de base da pele`).toMatch(/^#[0-9a-f]{6}$/)
      }
      expect(j.animations.map((a: { name: string }) => a.name)).toEqual(['Idle', 'Walk', 'Run', 'Victory', 'Greeting', 'Discovery'])
      const morph = j.meshes.flatMap((m: { extras?: { targetNames?: string[] } }) => m.extras?.targetNames ?? [])
      for (const e of ['Piscar', 'Sorriso', 'Surpresa', 'Alegria']) expect(morph).toContain(e)
    }
  })

  it('modelo estilizado: a aparência decide a cor de cada região', async () => {
    const { coresEstilizado, REGIOES_ESTILIZADO } = await import('../character3d/heroi')
    const { SKIN_TONES } = await import('../data/character/bases')
    const a = newAppearance('viajante', 'Tobias')
    const c = coresEstilizado(a)
    expect(Object.keys(c).sort()).toEqual([...REGIOES_ESTILIZADO].sort())
    expect(c.Pele).toBe(SKIN_TONES[a.skin])
    expect(c.Tunica).toMatch(/^#/)
    expect(coresEstilizado({ ...a, skin: 0 }).Pele).not.toBe(coresEstilizado({ ...a, skin: 5 }).Pele)
    // tons claros ganham saturação; os escuros, não
    const { saturacaoPele } = await import('../character3d/heroi')
    expect(saturacaoPele(SKIN_TONES[0])).toBeGreaterThan(1.2)
    expect(saturacaoPele(SKIN_TONES[5])).toBe(1)
  })

  it('cada base usa o próprio modelo estilizado quando ele existe; senão, o do corpo', async () => {
    const { modeloDe, MODELOS_POR_BASE } = await import('../character3d/heroi')
    const { existsSync } = await import('node:fs')
    for (const b of MODELOS_POR_BASE) expect(existsSync(`public/models/personagem/heroi-${b}.glb`), b).toBe(true)
    const v = newAppearance('viajante', 'Tobias')
    expect(modeloDe(v)).toBe('masculino')
    const p = newAppearance('pastora', 'Ana')
    expect(modeloDe(p)).toBe(MODELOS_POR_BASE.includes('pastora') ? 'pastora' : 'feminino')
    // trocar o corpo volta ao modelo do corpo escolhido
    expect(modeloDe({ ...p, body: 'masculino' })).toBe('masculino')
  })
})
