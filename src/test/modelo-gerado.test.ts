import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { HAIR_COLORS, SKIN_TONES, newAppearance } from '../data/character/bases'
import { ITEMS } from '../data/character/items'
import { DYES } from '../data/character/look'
import {
  arquivoMascaraGerado, arquivoModeloGerado, coresGerado, usaModeloGerado,
} from '../data/character/modeloGerado'
import { equipItem, unequipItem } from '../services/game/items'
import { definirCor, definirExpressao, restaurarOriginal } from '../services/game/aparencia'

/*
 * MODELO GERADO × PERSONALIZAÇÃO (data/character/modeloGerado.ts)
 * Matriz coberta: todas as opções normais do Personalizar ficam no gerado
 * (repintura por região + acessórios/barba/outros cabelos como objetos
 * separados no rig + cor dos olhos pintada). Estes testes
 * travam a matriz, as cores por região e o contrato dos arquivos
 * (GLBs rigados + máscaras).
 */

describe('regra do modelo gerado', () => {
  it('visual padrão das duas bases usa o modelo gerado, sem repintar nada', () => {
    for (const base of ['feminino', 'masculino'] as const) {
      const a = newAppearance(base, 'Nome')
      expect(usaModeloGerado(a)).toBe(true)
      expect(coresGerado(a)).toEqual({})
    }
  })

  it('equivalências sem efeito visual não derrubam para o procedural', () => {
    const a = newAppearance('feminino', 'Lia')
    expect(usaModeloGerado({ ...a, name: 'Outro nome', expressao: 'neutra', cores: {}, dyes: {} })).toBe(true)
    expect(usaModeloGerado({ ...a, baseOriginal: 'pastora' })).toBe(true)
    // cor do manto sem manto e cor da faixa sem cinto não mudam o visual
    expect(usaModeloGerado(definirCor(a, 'manto', '#2f4766'))).toBe(true)
    expect(coresGerado(definirCor(a, 'manto', '#2f4766'))).toEqual({})
    const semCinto = { ...a, equipped: { ...a.equipped, cinto: null } }
    expect(usaModeloGerado(definirCor(semCinto, 'faixa', '#8e3328'))).toBe(true)
  })

  it('expressão e rosto funcionam no modelo gerado', () => {
    const f = newAppearance('feminino', 'Lia')
    for (const e of ['neutra', 'sorriso', 'alegria', 'surpresa'] as const) {
      expect(usaModeloGerado(definirExpressao(f, e)), e).toBe(true)
    }
    for (const rosto of ['suave', 'marcante', 'sardas'] as const) {
      expect(usaModeloGerado({ ...f, face: rosto }), rosto).toBe(true)
    }
  })

  it('pele, cor do cabelo e estilos da print ficam no gerado (dois corpos)', () => {
    for (const base of ['feminino', 'masculino'] as const) {
      const a = newAppearance(base, 'Nome')
      for (let i = 0; i < SKIN_TONES.length; i++) expect(usaModeloGerado({ ...a, skin: i }), `pele ${i}`).toBe(true)
      for (let i = 0; i < HAIR_COLORS.length; i++) expect(usaModeloGerado({ ...a, hairColor: i }), `cabelo ${i}`).toBe(true)
      expect(usaModeloGerado(definirCor(a, 'cabelo', '#9a2f1f'))).toBe(true)
    }
    const f = newAppearance('feminino', 'Lia')
    const m = newAppearance('masculino', 'Tobias')
    for (const estilo of ['longo', 'tranca'] as const) expect(usaModeloGerado({ ...f, hairStyle: estilo }), estilo).toBe(true)
    for (const estilo of ['curto', 'ondulado', 'cacheado'] as const) expect(usaModeloGerado({ ...m, hairStyle: estilo }), estilo).toBe(true)
  })

  it('túnica, manto, cinto e calçado (todos os itens) ficam no gerado', () => {
    for (const base of ['feminino', 'masculino'] as const) {
      const a = newAppearance(base, 'Nome')
      for (const item of ITEMS.filter((i) => i.slot !== 'acessorio')) {
        expect(usaModeloGerado(equipItem(a, item.id)), `${base} ${item.id}`).toBe(true)
      }
      for (let i = 0; i < DYES.length; i++) {
        expect(usaModeloGerado({ ...a, dyes: { tunica: i } }), `tingimento túnica ${i}`).toBe(true)
        expect(usaModeloGerado({ ...equipItem(a, 'manto-marrom'), dyes: { manto: i } }), `tingimento manto ${i}`).toBe(true)
      }
      for (const regiao of ['tunica', 'faixa', 'couro'] as const) {
        expect(usaModeloGerado(definirCor(a, regiao, '#5c7046')), regiao).toBe(true)
      }
      expect(usaModeloGerado({ ...a, equipped: { ...a.equipped, manto: null, cinto: null } })).toBe(true)
    }
  })

  it('bolsa, sem acessório e cajado ficam no gerado nos dois corpos', () => {
    const f = newAppearance('feminino', 'Lia')
    const m = newAppearance('masculino', 'Tobias')
    expect(usaModeloGerado(equipItem(m, 'bolsa'))).toBe(true)
    expect(usaModeloGerado({ ...m, equipped: { ...m.equipped, acessorios: [] } })).toBe(true)
    expect(usaModeloGerado(m)).toBe(true) // cajado inicial
    expect(usaModeloGerado({ ...f, equipped: { ...f.equipped, acessorios: [] } })).toBe(true)
  })

  it('barba, outros cabelos, acessórios e cor dos olhos ficam no gerado', () => {
    const f = newAppearance('feminino', 'Lia')
    const m = newAppearance('masculino', 'Tobias')
    const cobertos = [
      { ...f, hairStyle: 'curto' as const },
      { ...f, hairStyle: 'raspado' as const },
      { ...f, hairStyle: 'ondulado' as const },
      { ...f, hairStyle: 'coque' as const },
      { ...f, hairStyle: 'cacheado' as const },
      { ...m, hairStyle: 'longo' as const },
      { ...m, hairStyle: 'raspado' as const },
      { ...m, hairStyle: 'coque' as const },
      { ...m, hairStyle: 'tranca' as const },
      { ...m, beard: 'curta' as const },
      { ...m, beard: 'cheia' as const },
      { ...m, face: 'barba' as const, beard: undefined },
      // caso da print do proprietário: feminina salva com cajado, sem bolsa
      { ...f, skin: 1, equipped: { tunica: 'tunica-terra', manto: null, calcado: 'sandalias-simples', cinto: 'cinto-couro', acessorios: ['cajado'] } },
      equipItem(f, 'pergaminho'),
      equipItem(f, 'lamparina'),
      equipItem(f, 'cesto'),
      equipItem(f, 'odre'),
      equipItem(f, 'lenco'),
      equipItem(f, 'colar'),
      equipItem(f, 'louros'),
      equipItem(m, 'lamparina'),
      equipItem(m, 'lenco'),
      equipItem(m, 'colar'),
      equipItem(m, 'louros'),
      definirCor(f, 'olhos', '#2f4766'),
      definirCor(m, 'olhos', '#2f4766'),
    ]
    for (const d of cobertos) expect(usaModeloGerado(d), JSON.stringify(d.equipped)).toBe(true)
    // só corpo incompatível com a base (a tela não produz) fica fora
    expect(usaModeloGerado({ ...f, body: 'masculino' as const })).toBe(false)
    expect(usaModeloGerado({ ...m, body: 'feminino' as const })).toBe(false)
  })

  it('auditoria: nenhuma opção normal do Personalizar cai no antigo (dois corpos)', () => {
    const cabelos = ['curto', 'raspado', 'ondulado', 'longo', 'cacheado', 'coque', 'tranca'] as const
    const rostos = ['suave', 'marcante', 'sardas'] as const
    const expressoes = ['neutra', 'sorriso', 'alegria', 'surpresa'] as const
    const regioes = ['cabelo', 'olhos', 'tunica', 'manto', 'faixa', 'couro'] as const
    for (const base of ['feminino', 'masculino'] as const) {
      const a = newAppearance(base, 'Nome')
      const variantes = [
        ...SKIN_TONES.map((_, i) => ({ ...a, skin: i })),
        ...HAIR_COLORS.map((_, i) => ({ ...a, hairColor: i })),
        ...cabelos.map((hairStyle) => ({ ...a, hairStyle })),
        ...rostos.map((face) => ({ ...a, face })),
        ...expressoes.map((e) => definirExpressao(a, e)),
        ...regioes.map((r) => definirCor(a, r, '#2f6fb2')),
        ...ITEMS.map((item) => equipItem(a, item.id)),
        ...ITEMS.filter((i) => i.slot === 'acessorio').map((item) => unequipItem(equipItem(a, item.id), item.id)),
        { ...a, equipped: { ...a.equipped, manto: null, cinto: null, acessorios: [] } },
        ...(base === 'masculino'
          ? [{ ...a, beard: 'curta' as const }, { ...a, beard: 'cheia' as const }]
          : []),
      ]
      for (const v of variantes) expect(usaModeloGerado(v), JSON.stringify(v)).toBe(true)
    }
  })

  it('combinação coberta continua gerado; restaurar o padrão também (reversível)', () => {
    const personalizado = definirCor(
      equipItem({ ...newAppearance('feminino', 'Lia'), skin: 5, hairColor: 4 }, 'tunica-purpura'),
      'cabelo', '#8a5a2b',
    )
    expect(usaModeloGerado(personalizado)).toBe(true)
    expect(usaModeloGerado(restaurarOriginal(personalizado))).toBe(true)
    expect(coresGerado(restaurarOriginal(personalizado))).toEqual({})
  })

  it('cores por região: alvo e âncora do padrão', () => {
    const f = newAppearance('feminino', 'Lia')
    const cores = coresGerado({ ...f, skin: 0, hairColor: 3 })
    expect(cores.pele).toEqual({ alvo: SKIN_TONES[0], ancora: SKIN_TONES[2] })
    expect(cores.cabelo).toEqual({ alvo: HAIR_COLORS[3], ancora: HAIR_COLORS[1] })
    // túnica listrada pinta listras; bordada/púrpura pintam a barra
    expect(coresGerado(equipItem(f, 'tunica-listrada')).listras).toBe('#8b5e34')
    expect(coresGerado(equipItem(f, 'tunica-bordada')).barra?.alvo).toBe('#c9a24a')
    expect(coresGerado(equipItem(f, 'tunica-purpura')).tunica?.alvo).toBe('#5b2c5e')
    // manto recolore o colete; tingimento e cor livre têm prioridade
    expect(coresGerado(equipItem(f, 'manto-azul')).colete).toEqual({ alvo: '#2c3f5c', ancora: '#6b4a2b' })
    expect(coresGerado({ ...equipItem(f, 'manto-azul'), dyes: { manto: 4 } }).colete?.alvo).toBe(DYES[4].color)
    expect(coresGerado(definirCor(equipItem(f, 'manto-azul'), 'manto', '#8e3328')).colete?.alvo).toBe('#8e3328')
    // cor do couro recolore botas e bolsa; calçado só as botas
    const couro = coresGerado(definirCor(f, 'couro', '#2e2620'))
    expect(couro.botas?.alvo).toBe('#2e2620')
    expect(couro.bolsa?.alvo).toBe('#2e2620')
    const sandalia = coresGerado(equipItem(f, 'sandalias-claras'))
    expect(sandalia.botas?.alvo).toBe('#a8794a')
    expect(sandalia.bolsa).toBeUndefined()
  })

  it('nomes de arquivo por corpo e qualidade (modelo e máscara)', () => {
    expect(arquivoModeloGerado('feminino', 'alta')).toBe('gerado-feminino.glb')
    expect(arquivoModeloGerado('feminino', 'leve')).toBe('gerado-feminino-leve.glb')
    expect(arquivoModeloGerado('masculino', 'alta')).toBe('gerado-masculino.glb')
    expect(arquivoModeloGerado('masculino', 'leve')).toBe('gerado-masculino-leve.glb')
    expect(arquivoMascaraGerado('feminino', 'alta')).toBe('gerado-feminino-mascara.png')
    expect(arquivoMascaraGerado('masculino', 'leve')).toBe('gerado-masculino-leve-mascara.png')
  })
})

interface GltfGerado {
  scenes: { extras?: { estilo?: string; rig?: string } }[]
  nodes: { name: string }[]
  skins: { joints: number[] }[]
  animations: { name: string }[]
  meshes: { primitives: { attributes: Record<string, number>; indices: number; targets?: Record<string, number>[] }[]; extras?: { targetNames?: string[] } }[]
  accessors: { count: number; min?: number[]; max?: number[] }[]
  images: { mimeType: string }[]
}

function lerGlb(caminho: string): GltfGerado {
  const d = readFileSync(caminho)
  const ln = d.readUInt32LE(12)
  return JSON.parse(d.subarray(20, 20 + ln).toString('utf8')) as GltfGerado
}

describe('GLBs gerados rigados e máscaras', () => {
  for (const corpo of ['feminino', 'masculino'] as const) {
    for (const quality of ['alta', 'leve'] as const) {
      const caminho = `public/models/personagem/${arquivoModeloGerado(corpo, quality)}`
      it(`${caminho}: esqueleto, skinning, clipes, altura e máscara`, () => {
        expect(existsSync(caminho)).toBe(true)
        const j = lerGlb(caminho)
        expect(j.scenes[0].extras?.estilo).toBe('gerado-print')
        const nomes = j.nodes.map((n) => n.name)
        for (const osso of ['quadril', 'tronco', 'peito', 'pescoco', 'cabeca', 'ombro-e', 'cotovelo-e', 'punho-e', 'ombro-d', 'joelho-e', 'tornozelo-d', 'cranio']) {
          expect(nomes, osso).toContain(osso)
        }
        expect(j.skins[0].joints.length).toBeGreaterThanOrEqual(15)
        expect(j.animations.map((a) => a.name)).toEqual(
          expect.arrayContaining(['Idle', 'Aceno', 'Comemoracao', 'Caminhada', 'Reacao']),
        )
        const prim = j.meshes[0].primitives[0]
        for (const atributo of ['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0']) {
          expect(prim.attributes[atributo], atributo).toBeTypeOf('number')
        }
        const tris = j.accessors[prim.indices].count / 3
        expect(tris).toBeLessThanOrEqual(quality === 'leve' ? 34000 : 50000)
        const pos = j.accessors[prim.attributes.POSITION]
        expect(pos.min?.[1]).toBeCloseTo(0, 3)
        expect(pos.max?.[1]).toBeCloseTo(1.7, 2)
        expect(j.images[0].mimeType).toBe('image/jpeg')
        // expressões: morph targets nomeados (piscar + as do guarda-roupa)
        expect(j.meshes[0].extras?.targetNames).toEqual(['Piscar', 'Sorriso', 'Alegria', 'Surpresa', 'Tristeza'])
        expect(prim.targets).toHaveLength(5)
        for (const alvo of prim.targets ?? []) expect(alvo.POSITION).toBeTypeOf('number')
        // máscara de regiões do mesmo tamanho da textura
        const mascara = `public/models/personagem/${arquivoMascaraGerado(corpo, quality)}`
        expect(existsSync(mascara), mascara).toBe(true)
        const png = readFileSync(mascara)
        expect(png.subarray(1, 4).toString()).toBe('PNG')
        // masculino tem faixa extra do rosto corrigido à direita da textura
        const largura = corpo === 'masculino'
          ? (quality === 'leve' ? 1536 : 3072)
          : (quality === 'leve' ? 1024 : 2048)
        expect(png.readUInt32BE(16)).toBe(largura)
        expect(png.readUInt32BE(20)).toBe(quality === 'leve' ? 1024 : 2048)
      })
    }
  }
})
