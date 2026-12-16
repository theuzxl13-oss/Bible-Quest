import type { BodyBuild, CharacterAppearance, Expressao, RegiaoCor } from '../../types'
import { BASES, getBase, newAppearance } from '../../data/character/bases'
import { bodyOf } from '../../data/character/look'

/*
 * EDITOR DE PERSONAGEM (v0.8): operações puras sobre a aparência.
 * As telas só chamam estas funções; o salvamento continua pelo saveCharacter
 * (repositório local), que guarda apenas identificadores, cores e configurações.
 */

const HEX = /^#[0-9a-f]{6}$/i

/** Regiões com cor livre da roupa.
 *  Identidade fixa (decisão de Matheus, 14/12/2026): só há dois
 *  personagens, o masculino e o feminino da imagem-conceito. Nesta
 *  versão (decisão de 15/12/2026, para lançar logo) o personagem fica
 *  travado exatamente como está: o Personalizar só muda nome e
 *  nome, sem opção de roupa, cores, acessórios ou expressão — a troca de
 *  roupa fica para uma atualização futura. As regiões abaixo ficam
 *  guardadas para essa atualização; nada na interface as oferece. */
export const REGIOES_COR: { id: RegiaoCor; label: string; paleta: string[] }[] = [
  { id: 'tunica', label: 'Túnica', paleta: ['#efe4cc', '#e3d3ae', '#b5893f', '#8b5e34', '#5c7046', '#3e5c76', '#2f4766', '#8e3328', '#5b2c5e'] },
  { id: 'manto', label: 'Manto', paleta: ['#6e4426', '#8b5e34', '#4a3324', '#b07a3a', '#5c7046', '#2f4766', '#8e3328', '#5b2c5e', '#3a3532'] },
  { id: 'faixa', label: 'Faixa e cinto', paleta: ['#2b7a8c', '#1e3b4c', '#3e5c76', '#8e3328', '#b5893f', '#5c7046', '#6e4426', '#e3d3ae', '#5b2c5e'] },
  { id: 'couro', label: 'Couro (sandálias e braçadeiras)', paleta: ['#432818', '#5a3a22', '#7a4f2a', '#9a6a3a', '#2e2620', '#6b4a36'] },
]

/** Guardado para uma atualização futura: nesta versão não há escolha de
 *  expressão (rosto travado no original, 15/12/2026). */
export const EXPRESSOES: { id: Expressao; label: string }[] = [
  { id: 'neutra', label: 'Serena' },
  { id: 'sorriso', label: 'Sorriso' },
  { id: 'alegria', label: 'Alegre' },
  { id: 'surpresa', label: 'Curiosa' },
]

/** Define (ou, com `undefined`, retira) a cor livre de uma região. Cor inválida é ignorada. */
export function definirCor(a: CharacterAppearance, regiao: RegiaoCor, hex: string | undefined): CharacterAppearance {
  if (hex !== undefined && !HEX.test(hex)) return a
  const cores = { ...a.cores }
  if (hex === undefined) delete cores[regiao]
  else cores[regiao] = hex.toLowerCase()
  const out: CharacterAppearance = { ...a, cores }
  if (Object.keys(cores).length === 0) delete out.cores
  return out
}

export function definirExpressao(a: CharacterAppearance, e: Expressao): CharacterAppearance {
  const out: CharacterAppearance = { ...a, expressao: e }
  if (e === 'neutra') delete out.expressao
  return out
}

/**
 * Identidade fixa: força pele/cabelo/rosto/barba E o visual padrão
 * completo do personagem escolhido (preset da base: túnica, manto,
 * calçado, cinto e acessórios), tirando tingimentos, cores livres e a
 * expressão de aparências salvas antigas. Preserva só nome e corpo —
 * nesta versão não há troca de roupa e o rosto fica travado no original
 * (15/12/2026), então nenhuma combinação antiga pode aparecer com outra
 * roupa ou outro rosto. É aplicada ao carregar, ao abrir o Personalizar
 * e ao salvar.
 */
export function identidadeFixa(a: CharacterAppearance): CharacterAppearance {
  const corpo = bodyOf(a)
  const base = BASES.find((b) => b.id === corpo) ?? getBase(a.base) ?? BASES[0]
  const p = base.preset
  const equipped = { ...p.equipped, acessorios: [...p.equipped.acessorios] }
  const out: CharacterAppearance = {
    ...a, base: base.id, body: corpo, skin: p.skin, face: p.face,
    hairStyle: p.hairStyle, hairColor: p.hairColor, beard: p.beard ?? 'nenhuma', equipped,
  }
  delete out.cores
  delete out.dyes
  delete out.expressao // rosto travado: expressão antiga não volta
  const e = a.equipped
  const igual = out.base === a.base && out.body === a.body && out.skin === a.skin
    && out.face === a.face && out.hairStyle === a.hairStyle && out.hairColor === a.hairColor
    && out.beard === a.beard && a.cores === undefined && a.dyes === undefined && a.expressao === undefined
    && e.tunica === equipped.tunica && e.manto === equipped.manto && e.calcado === equipped.calcado
    && e.cinto === equipped.cinto && e.acessorios.join(',') === equipped.acessorios.join(',')
  return igual ? a : out
}

/** Troca entre os dois personagens (Configurações), mantendo o nome; a roupa é a padrão do personagem escolhido e o rosto fica travado. */
export function trocarPersonagem(a: CharacterAppearance, corpo: BodyBuild): CharacterAppearance {
  return identidadeFixa({ ...a, base: corpo, body: corpo })
}

/** Aparência original do personagem-base, mantendo a identidade (id) e o nome. */
export function restaurarOriginal(a: CharacterAppearance): CharacterAppearance {
  const base = newAppearance(a.base, a.name)
  return { ...base, id: a.id, name: a.name }
}
