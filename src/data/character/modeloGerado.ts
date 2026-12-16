import type { CharacterAppearance, HairStyle } from '../../types'
import { BASES, HAIR_COLORS, SKIN_TONES } from './bases'
import { getItem, type BeltItem, type FootwearItem, type MantleItem, type TunicItem } from './items'
import { DYES, bodyOf } from './look'

/*
 * MODELO GERADO DA IMAGEM-CONCEITO × PERSONALIZAÇÃO
 *
 * Os modelos gerados (public/models/personagem/gerado-<corpo>.glb, rigados
 * por tools/personagem/gerado/riggar.py) são peça única fundida: roupa,
 * cabelo, bolsa e rosto vêm pintados na malha. A personalização de COR é
 * feita repintando a textura por região (máscaras geradas por
 * tools/personagem/gerado/mascaras.py; runtime em character3d/gerado.ts),
 * ancorada no visual padrão: escolher a opção padrão não muda um pixel da
 * print, e as outras opções deslocam a cor a partir dela preservando o
 * sombreamento pintado.
 *
 * COBERTURA (todas as opções normais do Personalizar, nos dois corpos):
 * - expressão (Serena/Sorriso/Alegre/Curiosa), rosto (Suave/Sobrancelhas
 *   marcantes/Sardas) e cor livre dos olhos: morphs + pintura na textura;
 * - tom de pele: os 6; cor do cabelo: as 6 + cor livre;
 * - estilo de cabelo: os da forma da print (feminino longo/trança,
 *   masculino curto/médio/cacheado) são a própria malha; os demais entram
 *   como cabelo 3D sobreposto, com o cabelo fundido encolhido por baixo;
 * - barba curta/cheia: geometria sobreposta ao rosto;
 * - túnica: os 8 itens (cor + listras/barra bordada pintadas), os 8
 *   tingimentos e a cor livre;
 * - manto: os 8 itens, tingimentos e cor livre — aparece como o colete da
 *   print recolorido (a forma é a do colete, não a de um manto solto);
 * - cinto: os 5 itens e a cor livre da faixa (recolorem a faixa/cinto da
 *   cintura; no feminino ela é quase toda coberta pelo colete/bolsa);
 * - calçado: os 5 itens recolorem as botas da print (a forma continua a
 *   das botas); cor livre do couro recolore botas + bolsa/alça;
 * - acessórios: bolsa é a da print; cajado, pergaminho, lamparina, cesto,
 *   odre, lenço, colar e louros são objetos 3D separados presos ao
 *   esqueleto. Sem bolsa (ou com odre no lugar), a bolsa fundida é
 *   encolhida e repintada na cor da túnica para sumir do visual.
 *
 * Só cai no procedural uma aparência cujo corpo não bate com a base
 * (combinação que o Personalizar não produz) ou se o GLB/máscara falharem
 * ao carregar; sem WebGL continua o desenho 2D. A qualidade leve usa os
 * arquivos -leve. A aparência salva nunca muda, só o renderizador.
 *
 * Equivalências sem efeito visual que não derrubam: nome/id, cores e
 * tingimentos ausentes/vazios, cor do manto sem manto equipado, cor da
 * faixa sem cinto, corpo/barba ausentes deduzidos iguais aos da base e
 * baseOriginal de perfil convertido.
 */

export type CorpoGerado = 'masculino' | 'feminino'

/** Arquivo do modelo gerado de um corpo/qualidade (em public/models/personagem/). */
export function arquivoModeloGerado(corpo: CorpoGerado, quality: 'alta' | 'leve'): string {
  return `gerado-${corpo}${quality === 'leve' ? '-leve' : ''}.glb`
}

/** Arquivo da máscara de regiões (recolorização) do mesmo corpo/qualidade. */
export function arquivoMascaraGerado(corpo: CorpoGerado, quality: 'alta' | 'leve'): string {
  return `gerado-${corpo}${quality === 'leve' ? '-leve' : ''}-mascara.png`
}

/** Estilos de cabelo cuja forma a print já tem, por corpo. */
export const CABELOS_GERADO: Record<CorpoGerado, HairStyle[]> = {
  feminino: ['longo', 'tranca'],
  masculino: ['curto', 'ondulado', 'cacheado'],
}

/** A aparência é coberta pelo modelo gerado (ver matriz no topo)? */
export function usaModeloGerado(a: CharacterAppearance): boolean {
  const base = BASES.find((b) => b.id === a.base)
  if (!base) return false
  // todas as opções do Personalizar são cobertas (ver matriz no topo);
  // só uma combinação corpo×base que a tela não produz fica no procedural
  return bodyOf(a) === base.preset.body
}

/** A bolsa fundida da print deve sumir (sem bolsa ou odre no lugar dela)? */
export function esconderBolsaGerado(a: CharacterAppearance): boolean {
  return !a.equipped.acessorios.includes('bolsa')
}

/** O cabelo fundido deve encolher para outro estilo/lenço entrar por cima? */
export function encolherCabeloGerado(a: CharacterAppearance): boolean {
  const corpo = bodyOf(a)
  return !CABELOS_GERADO[corpo].includes(a.hairStyle) || a.equipped.acessorios.includes('lenco')
}

/** Regiões repintáveis da textura do modelo gerado. */
export type RegiaoGerado = 'pele' | 'tunica' | 'cabelo' | 'faixa' | 'botas' | 'colete' | 'barra' | 'bolsa'

export interface CorRegiao {
  /** Cor escolhida (#rrggbb). */
  alvo: string
  /** Cor da opção padrão: alvo == ancora não muda a print. */
  ancora: string
}

/**
 * Cores por região para repintar o modelo gerado a partir da aparência.
 * Só entram regiões cujo alvo difere da âncora (o padrão da base); lista
 * vazia = textura original da print, sem baixar máscara.
 */
export function coresGerado(a: CharacterAppearance): Partial<Record<RegiaoGerado, CorRegiao>> & { listras?: string } {
  const base = BASES.find((b) => b.id === a.base)
  if (!base) return {}
  const p = base.preset
  const out: Partial<Record<RegiaoGerado, CorRegiao>> & { listras?: string } = {}
  const por = (regiao: RegiaoGerado, alvo: string | undefined, ancora: string) => {
    if (alvo && alvo.toLowerCase() !== ancora.toLowerCase()) out[regiao] = { alvo: alvo.toLowerCase(), ancora }
  }
  por('pele', SKIN_TONES[a.skin] ?? SKIN_TONES[p.skin], SKIN_TONES[p.skin])
  por('cabelo', a.cores?.cabelo ?? HAIR_COLORS[a.hairColor] ?? HAIR_COLORS[p.hairColor], HAIR_COLORS[p.hairColor])

  const tunica = getItem(a.equipped.tunica) as TunicItem | undefined
  const tunicaPadrao = getItem(p.equipped.tunica) as TunicItem
  const dyeT = a.dyes?.tunica !== undefined ? DYES[a.dyes.tunica]?.color : undefined
  const corTunica = a.cores?.tunica ?? dyeT ?? tunica?.color
  por('tunica', corTunica, tunicaPadrao.color)
  if (tunica?.stripes && !a.cores?.tunica && dyeT === undefined) out.listras = tunica.stripes
  if (tunica?.trim) por('barra', tunica.trim, '#8b5e34')
  else if (out.tunica && corTunica) {
    // bordado acompanha a túnica: dourado tingido da cor nova, senão o
    // bordado lilás da print ficava rosado sobre a cor escolhida
    const mistura = (hex: string, outro: string, f: number) => '#' + [0, 1, 2].map((i) => {
      const a1 = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
      const a2 = parseInt(outro.slice(1 + i * 2, 3 + i * 2), 16)
      return Math.round(a1 * (1 - f) + a2 * f).toString(16).padStart(2, '0')
    }).join('')
    por('barra', mistura(corTunica, '#d9b36a', 0.55), '#8b5e34')
  }

  const manto = getItem(a.equipped.manto) as MantleItem | undefined
  if (manto) {
    const dyeM = a.dyes?.manto !== undefined ? DYES[a.dyes.manto]?.color : undefined
    por('colete', a.cores?.manto ?? dyeM ?? manto.color, '#6b4a2b')
    if (manto.stripes && !a.cores?.manto && dyeM === undefined) out.listras = out.listras ?? manto.stripes
    if (manto.trim) por('barra', manto.trim, '#8b5e34')
  }

  const cinto = getItem(a.equipped.cinto) as BeltItem | undefined
  const cintoPadrao = getItem(p.equipped.cinto) as BeltItem
  if (cinto) por('faixa', a.cores?.faixa ?? cinto.color, cintoPadrao.color)

  const calcado = getItem(a.equipped.calcado) as FootwearItem | undefined
  const calcadoPadrao = getItem(p.equipped.calcado) as FootwearItem
  por('botas', a.cores?.couro ?? calcado?.color, calcadoPadrao.color)
  if (a.cores?.couro && !esconderBolsaGerado(a)) por('bolsa', a.cores.couro, calcadoPadrao.color)
  // sem bolsa: gerado.ts encolhe a bolsa fundida e pinta só os vértices
  // dela na cor da túnica (a região da máscara tem respingos no rosto)
  return out
}
