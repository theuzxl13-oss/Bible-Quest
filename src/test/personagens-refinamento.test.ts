import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { arquivoLeve } from '../character3d/heroi'

/*
 * Reformulação visual, entrega 1 (personagens) — rodada de refinamento.
 * Confere nos GLB publicados: a variante do modo leve (mesmas peças, esqueleto, animações e
 * expressões, com menos triângulos e o corpo/rosto intactos), a túnica nova (peças com a mesma
 * textura de linho, malha regular), a barba cheia claramente maior que a curta e as sobrancelhas
 * marcantes com formato próprio.
 */

interface Gltf {
  meshes: { name?: string; primitives: { attributes: Record<string, number>; indices: number; material?: number }[]; extras?: { targetNames?: string[] } }[]
  materials: { name: string; pbrMetallicRoughness?: { baseColorTexture?: { index: number }; baseColorFactor?: number[] } }[]
  accessors: { count: number; min?: number[]; max?: number[] }[]
  textures: { source?: number; extensions?: Record<string, { source: number }> }[]
  images: unknown[]
  animations: { name: string }[]
  skins: { joints: number[] }[]
  scenes: { extras?: { estilo?: string } }[]
}

function ler(f: string): Gltf {
  const b = readFileSync(f)
  const n = b.readUInt32LE(12)
  return JSON.parse(b.subarray(20, 20 + n).toString('utf8'))
}

/** triângulos por peça (nome depois de "__" no material) */
function trisPorPeca(j: Gltf) {
  const out: Record<string, number> = {}
  for (const m of j.meshes) {
    for (const p of m.primitives) {
      const nome = p.material !== undefined ? j.materials[p.material].name.split('__')[1] : '?'
      out[nome] = (out[nome] ?? 0) + j.accessors[p.indices].count / 3
    }
  }
  return out
}

/** caixa (min, max) da posição de uma peça, no espaço quantizado comum do arquivo */
function caixa(j: Gltf, peca: string) {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const m of j.meshes) {
    for (const p of m.primitives) {
      if (p.material === undefined || j.materials[p.material].name.split('__')[1] !== peca) continue
      const a = j.accessors[p.attributes.POSITION]
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], a.min![k])
        max[k] = Math.max(max[k], a.max![k])
      }
    }
  }
  return { min, max, tam: max.map((v, k) => v - min[k]) }
}

const CORPOS = ['masculino', 'feminino'] as const

describe('personagens: rodada de refinamento', () => {
  it('o modo leve usa a variante "-leve" do mesmo modelo', () => {
    expect(arquivoLeve('masculino')).toBe('masculino-leve')
    expect(arquivoLeve('feminino')).toBe('feminino-leve')
  })

  for (const corpo of CORPOS) {
    it(`${corpo}: a variante leve tem as mesmas peças, esqueleto, animações e expressões, com menos triângulos`, () => {
      const fa = `public/models/personagem/heroi-${corpo}.glb`
      const fl = `public/models/personagem/heroi-${arquivoLeve(corpo)}.glb`
      expect(existsSync(fl), fl).toBe(true)
      const a = ler(fa)
      const l = ler(fl)
      const pa = trisPorPeca(a)
      const pl = trisPorPeca(l)
      expect(Object.keys(pl).sort()).toEqual(Object.keys(pa).sort())
      expect(l.scenes[0].extras?.estilo).toBe('modular')
      expect(l.animations.map((x) => x.name)).toEqual(a.animations.map((x) => x.name))
      expect(l.skins[0].joints.length).toBe(a.skins[0].joints.length)
      const morph = (j: Gltf) => j.meshes.flatMap((m) => m.extras?.targetNames ?? []).sort()
      expect(morph(l)).toEqual(morph(a))
      // corpo e rosto intactos; cabelos e roupas mais leves
      expect(pl.Corpo).toBe(pa.Corpo)
      for (const p of ['Tunica_cima', 'Tunica_saia', 'Cabelo_longo', 'Cabelo_curto']) expect(pl[p], p).toBeLessThan(pa[p] * 0.7)
      const total = (x: Record<string, number>) => Object.values(x).reduce((s, v) => s + v, 0)
      expect(total(pl)).toBeLessThan(total(pa) * 0.75)
      // o arquivo leve é menor
      expect(readFileSync(fl).length).toBeLessThan(readFileSync(fa).length)
    })

    it(`${corpo}: a túnica nova é uma peça de linho só, com a mesma textura em cima e nas saias`, () => {
      const j = ler(`public/models/personagem/heroi-${corpo}.glb`)
      const tex = (peca: string) => {
        const m = j.materials.find((x) => x.name === `Tunica__${peca}`)
        expect(m, peca).toBeTruthy()
        const t = j.textures[m!.pbrMetallicRoughness!.baseColorTexture!.index]
        return t.source ?? Object.values(t.extensions ?? {})[0]?.source
      }
      const fonte = tex('Tunica_cima')
      expect(fonte).toBeTypeOf('number')
      expect(tex('Tunica_saia')).toBe(fonte)
      expect(tex('Tunica_saia_curta')).toBe(fonte)
      // malha regular, sem a redução que deformava a primeira versão: orçamento folgado mas limitado
      const t = trisPorPeca(j)
      expect(t.Tunica_cima).toBeGreaterThan(4000)
      expect(t.Tunica_cima).toBeLessThan(12000)
      // a saia longa desce mais que a curta (bainha na canela desde a fidelidade
      // ao conceito, para as botas aparecerem); as duas começam na cintura
      const longa = caixa(j, 'Tunica_saia')
      const curta = caixa(j, 'Tunica_saia_curta')
      expect(longa.tam[1]).toBeGreaterThan(curta.tam[1] * 1.2)
      expect(Math.abs(longa.max[1] - curta.max[1])).toBeLessThan(longa.tam[1] * 0.02)
    })

    it(`${corpo}: sobrancelhas marcantes têm formato próprio (mais longas que as suaves)`, () => {
      const j = ler(`public/models/personagem/heroi-${corpo}.glb`)
      const suave = caixa(j, 'Sobrancelhas')
      const marc = caixa(j, 'Sobrancelhas_marcantes')
      expect(marc.tam[0]).toBeGreaterThan(suave.tam[0] * 1.03)
      expect(marc.tam[1]).toBeGreaterThan(suave.tam[1])
    })
  }

  it('masculino: a barba cheia tem volume e comprimento claramente maiores que a curta', () => {
    const j = ler('public/models/personagem/heroi-masculino.glb')
    const curta = caixa(j, 'Barba_curta')
    const cheia = caixa(j, 'Barba_cheia')
    // desce bem abaixo do queixo (y para cima no glTF) e projeta mais para a frente
    expect(cheia.tam[1]).toBeGreaterThan(curta.tam[1] * 1.2)
    expect(cheia.min[1]).toBeLessThan(curta.min[1] - curta.tam[1] * 0.15)
    expect(cheia.tam[2]).toBeGreaterThan(curta.tam[2] * 1.1)
  })
})

describe('expressões do modelo modular', () => {
  it('intensidades sem exagero: cada expressão usa a sua forma, no máximo 1,3', async () => {
    const { EXPRESSAO_BASE } = await import('../character3d/heroi')
    expect(EXPRESSAO_BASE.neutra).toEqual({})
    expect(Object.keys(EXPRESSAO_BASE.sorriso)).toEqual(['Sorriso'])
    expect(Object.keys(EXPRESSAO_BASE.alegria)).toEqual(['Alegria'])
    expect(Object.keys(EXPRESSAO_BASE.surpresa)).toEqual(['Surpresa'])
    for (const e of Object.values(EXPRESSAO_BASE)) for (const v of Object.values(e)) expect(v).toBeLessThanOrEqual(1.3)
  })
})

describe('acabamento final das roupas', () => {
  it('a túnica sempre leva gola bordada e a barra da saia em uso; a fivela só no cinto que tem fivela', async () => {
    const { pecasVisiveis } = await import('../character3d/heroi')
    const { newAppearance } = await import('../data/character/bases')
    const { equipItem } = await import('../services/game/items')
    const a = newAppearance('masculino', 'Tobias')
    const v = pecasVisiveis(a)
    expect(v).toContain('Tunica_gola')
    expect(v.filter((p) => p.startsWith('Tunica_barra'))).toHaveLength(1)
    expect(pecasVisiveis(equipItem(a, 'cinto-bronze'))).toContain('Cinto_fivela')
    expect(pecasVisiveis(equipItem(a, 'cinto-couro'))).not.toContain('Cinto_fivela')
    expect(pecasVisiveis(equipItem(a, 'manto-azul'))).toContain('Manto')
  })

  it('cores da barra bordada: a barra do item quando existe; senão, um tom profundo da própria túnica', async () => {
    const { coresDaBarra, corDaCostura } = await import('../character3d/heroi')
    expect(coresDaBarra('#efe3c4', '#c9a24a')[0]).toBe('#c9a24a')
    const [fundo, fio] = coresDaBarra('#efe3c4')
    expect(fundo).toMatch(/^#[0-9a-f]{6}$/)
    expect(fundo).not.toBe('#efe3c4')
    expect(fio).not.toBe(fundo)
    // costura visível sobre túnica clara e escura
    expect(corDaCostura('#efe3c4')).not.toBe('#efe3c4')
    expect(corDaCostura('#2b2b44')).not.toBe('#2b2b44')
  })

  for (const corpo of CORPOS) {
    it(`${corpo}: gola, barras, fivela e mantos existem no modelo com materiais próprios (bordado, pesponto, metal, lã)`, () => {
      const j = ler(`public/models/personagem/heroi-${corpo}.glb`)
      const nomes = new Set(j.materials.map((m) => m.name))
      for (const n of ['Barra__Tunica_gola', 'Costura__Tunica_gola', 'Barra__Tunica_barra', 'Costura__Tunica_barra', 'Barra__Tunica_barra_curta', 'Metal__Cinto_fivela', 'Manto__Manto', 'Manto__Manto_longo', 'Manto__Xale']) {
        expect(nomes.has(n), n).toBe(true)
      }
      const t = trisPorPeca(j)
      // detalhes leves: gola e barra custam pouco perto da túnica; mantos dentro do orçamento
      expect(t.Tunica_gola).toBeLessThan(t.Tunica_cima * 0.5)
      expect(t.Tunica_barra).toBeLessThan(t.Tunica_saia * 0.5)
      for (const m of ['Manto', 'Manto_longo', 'Xale']) expect(t[m], m).toBeLessThan(6000)
      // a barra fica na altura da bainha da saia longa (embaixo) e a gola no alto da túnica
      const barra = caixa(j, 'Tunica_barra')
      const saia = caixa(j, 'Tunica_saia')
      expect(barra.min[1]).toBeLessThan(saia.min[1] + saia.tam[1] * 0.1)
      const gola = caixa(j, 'Tunica_gola')
      const cima = caixa(j, 'Tunica_cima')
      expect(gola.max[1]).toBeGreaterThan(cima.max[1] - cima.tam[1] * 0.1)
    })
  }
})

describe('fidelidade ao conceito (GLB chibi)', () => {
  it('colete e faixa são peças do GLB, com as exceções estruturais do conceito', async () => {
    const { pecasVisiveis, PECAS_DO_MODELO } = await import('../character3d/heroi')
    const { newAppearance } = await import('../data/character/bases')
    const { equipItem } = await import('../services/game/items')
    expect(PECAS_DO_MODELO).toContain('Colete')
    expect(PECAS_DO_MODELO).toContain('Faixa_cabeca')
    const a = newAppearance('feminino', 'Lia')
    expect(pecasVisiveis(a)).toContain('Colete')
    expect(pecasVisiveis(a)).toContain('Faixa_cabeca')
    // manto substitui o colete; lenço e capuz escondem a faixa
    expect(pecasVisiveis(equipItem(a, 'manto-azul'))).not.toContain('Colete')
    expect(pecasVisiveis(equipItem(a, 'lenco'))).not.toContain('Faixa_cabeca')
    expect(pecasVisiveis(equipItem(a, 'manto-capuz'))).not.toContain('Faixa_cabeca')
    for (const corpo of CORPOS) {
      for (const sufixo of ['', '-leve']) {
        const j = ler(`public/models/personagem/heroi-${corpo}${sufixo}.glb`)
        expect(j.scenes[0].extras?.estilo, corpo + sufixo).toBe('modular')
        const t = trisPorPeca(j)
        expect(t.Colete, corpo + sufixo).toBeGreaterThan(500)
        expect(t.Faixa_cabeca, corpo + sufixo).toBeGreaterThan(200)
        expect(t.Colete).toBeLessThan(3000)
        expect(t.Faixa_cabeca).toBeLessThan(1000)
      }
    }
  })

  it('o runtime usa o gerado em toda a personalização normal', async () => {
    const { modeloEmUso } = await import('../character3d/runtime')
    expect(modeloEmUso).toBe('gerado-personalizacao-completa')
  })

  it('polimento chibi-2: faixa vinho no GLB, tranças frontais e bolsa com alça', () => {
    for (const corpo of CORPOS) {
      for (const sufixo of ['', '-leve']) {
        const j = ler(`public/models/personagem/heroi-${corpo}${sufixo}.glb`) as Gltf & {
          materials: { name: string; pbrMetallicRoughness?: { baseColorFactor?: number[] } }[]
          scenes: { extras?: { fidelidade?: string } }[]
        }
        expect(j.scenes[0].extras?.fidelidade, corpo + sufixo).toBe('chibi-2')
        // faixa vinho já no material (não depende de tingimento pelo cinto)
        const faixa = j.materials.find((m) => m.name === 'FaixaTecida__Faixa_cabeca')
        const [r, g, b] = faixa?.pbrMetallicRoughness?.baseColorFactor ?? []
        expect(r, corpo + sufixo).toBeGreaterThan(0.4)
        expect(r).toBeGreaterThan(g * 2)
        expect(b).toBeGreaterThan(g)
        const t = trisPorPeca(j)
        // tranças frontais somadas à peça (antes ~7,9k/3,9k tris) e bolsa
        // com alça larga + aba (antes ~1,27k tris)
        expect(t.Cabelo_tranca, corpo + sufixo).toBeGreaterThan(sufixo ? 4200 : 8200)
        expect(t.Bolsa, corpo + sufixo).toBeGreaterThan(1400)
        expect(j.animations.map((a) => a.name)).toEqual(
          expect.arrayContaining(['Idle', 'Walk', 'Run', 'Victory', 'Greeting', 'Discovery']))
      }
    }
  })

  it('retrato do HUD enquadra o rosto, não o corpo inteiro', async () => {
    const THREE = await import('three')
    const { enquadramentoFoto } = await import('../character3d/runtime')
    const { clarearPele } = await import('../character3d/heroi')
    const root = new THREE.Group()
    const head = new THREE.Object3D()
    head.name = 'head'
    head.position.y = 1.11
    root.add(head)
    const retrato = enquadramentoFoto(root, 'retrato')
    expect(retrato.height).toBeLessThan(0.7)
    expect(retrato.target.y).toBeGreaterThan(1.05)
    expect(enquadramentoFoto(root, 'rosto').height).toBeLessThan(retrato.height)
    // pele clareada preserva a ordem dos tons
    const lum = (hex: string) => new THREE.Color(hex).r + new THREE.Color(hex).g + new THREE.Color(hex).b
    expect(lum(clarearPele('#c98e62'))).toBeGreaterThan(lum('#c98e62'))
    expect(lum(clarearPele('#5a3520'))).toBeLessThan(lum(clarearPele('#f3d2b3')))
  })
})
