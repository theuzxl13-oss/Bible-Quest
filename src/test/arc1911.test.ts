import { describe, expect, it } from 'vitest'
import { QUESTIONS, getQuestion } from '../data/questions'
import { STORY_SEQUENCE, BIBLE_SOURCE_NOTE } from '../data/story'
import { CHARACTERS } from '../data/library/characters'
import type { MultipleChoiceQuestion } from '../types'

/**
 * Correções editoriais da auditoria ARC 1911
 * (docs/relatorios/AUDITORIA_EDITORIAL_ARC1911.md).
 */

const passagens = STORY_SEQUENCE.flatMap((e) => e.passages ?? [])
const passagem = (ref: string) => passagens.find((p) => p.reference === ref)?.text
const textoDe = (o: unknown) => JSON.stringify(o)
const todoConteudo = textoDe(QUESTIONS) + textoDe(passagens) + textoDe(CHARACTERS)

describe('Êxodo 3:14 e pergunta mo-07 (ARC 1911)', () => {
  const q = getQuestion('mo-07') as MultipleChoiceQuestion

  it('mantém ID, tipo, fase e mecânica', () => {
    expect(q).toBeDefined()
    expect(q.type).toBe('complete')
    expect(q.experienceId).toBe('ex-sarca')
    expect(q.reference).toBe('Êxodo 3:14')
    expect(q.verse).toBe('E disse Deus a Moisés: SEREI O QUE ____.')
  })

  it('tem SEREI como única resposta correta, com SOU, ESTOU e FUI como erradas', () => {
    expect(q.options).toEqual(['SEREI', 'SOU', 'ESTOU', 'FUI'])
    expect(q.options[q.answer]).toBe('SEREI')
    expect(q.options.filter((o) => o === 'SEREI')).toHaveLength(1)
    expect(new Set(q.options).size).toBe(4)
  })

  it('a lacuna preenchida reproduz a ARC 1911', () => {
    expect(q.verse!.replace('____', q.options[q.answer])).toBe('E disse Deus a Moisés: SEREI O QUE SEREI.')
  })

  it('a passagem da fase usa "SEREI O QUE SEREI"', () => {
    expect(passagem('Êxodo 3:14')).toBe('E disse Deus a Moisés: SEREI O QUE SEREI.')
  })
})

describe('passagens corrigidas conforme a ARC 1911', () => {
  it.each([
    ['Gênesis 2:18', 'Não é bom que o homem esteja só; far-lhe-ei uma ajudadora que esteja como diante dele.'],
    ['Gênesis 5:24', 'E andou Enoque com Deus; e não estava mais, porquanto Deus para si o tomou.'],
    ['Gênesis 13:8', 'Ora, não haja contenda entre mim e ti e entre os meus pastores e os teus pastores, porque irmãos varões somos.'],
    ['Gênesis 15:6', 'E creu ele no Senhor, e imputou-lhe isto por justiça.'],
    ['Gênesis 28:12', 'E sonhou: e eis uma escada era posta na terra, cujo topo tocava nos céus; e eis que os anjos de Deus subiam e desciam por ela.'],
    ['Gênesis 41:16', 'Sem mim é isso; Deus responderá paz a Faraó.'],
    ['Gênesis 50:20', 'Vós bem intentastes mal contra mim, porém Deus o intentou para bem.'],
    ['Êxodo 14:14', 'O Senhor pelejará por vós, e vos calareis.'],
  ])('%s', (ref, texto) => {
    expect(passagem(ref)).toBe(texto)
  })
})

describe('não restam as redações divergentes da auditoria', () => {
  it.each([
    'EU SOU',
    'adjutora',
    'não se viu mais',
    'foi-lhe imputado',
    'tornou em',
    'não está em mim',
    'resposta de paz',
    'dará resposta de',
    'e vós vos',
    'toda árvore',
    'O amor é sofredor',
    'há tempo para todo o propósito',
    'escada posta',
    'eis uma ____ posta',
    'porque irmãos somos',
    'Não fui mais visto',
  ])('"%s"', (trecho) => {
    expect(todoConteudo).not.toContain(trecho)
  })

  it('revisão concluída: a nota da fonte não traz mais o aviso "Em revisão contra a fonte"', () => {
    // os 9 trechos pendentes foram conferidos nas páginas impressas da edição de 1911
    // (docs/relatorios/VALIDACAO_FINAL_ARC1911.md); a identificação da fonte continua
    expect(BIBLE_SOURCE_NOTE).toBe('Texto bíblico: Almeida Revista e Corrigida, edição de 1911 (domínio público), com ortografia atualizada.')
    expect(BIBLE_SOURCE_NOTE).not.toMatch(/revis[ãa]o contra a fonte/i)
  })
})

describe('integridade das respostas (todas as perguntas)', () => {
  it('cada pergunta de alternativas tem exatamente uma resposta válida e nenhuma alternativa repetida', () => {
    for (const q of QUESTIONS) {
      if (q.type === 'truefalse') {
        expect(typeof q.answer, q.id).toBe('boolean')
        continue
      }
      if (q.type === 'order') {
        expect(new Set(q.items).size, q.id).toBe(q.items.length)
        continue
      }
      if (q.type === 'memory' || q.type === 'match') {
        expect(new Set(q.pairs.map((p) => p.a)).size, q.id).toBe(q.pairs.length)
        expect(new Set(q.pairs.map((p) => p.b)).size, q.id).toBe(q.pairs.length)
        continue
      }
      const m = q as MultipleChoiceQuestion
      expect(Number.isInteger(m.answer), m.id).toBe(true)
      expect(m.answer, m.id).toBeGreaterThanOrEqual(0)
      expect(m.answer, m.id).toBeLessThan(m.options.length)
      const normal = m.options.map((o) => o.trim().toLocaleLowerCase('pt-BR'))
      expect(new Set(normal).size, m.id).toBe(m.options.length)
    }
  })

  it('cada "Complete o versículo" tem uma única lacuna', () => {
    for (const q of QUESTIONS) {
      if (q.type !== 'complete') continue
      expect(q.verse?.split('____').length, q.id).toBe(2)
    }
  })

  it('as respostas das perguntas corrigidas continuam as mesmas', () => {
    const esperado: Record<string, string> = {
      'hm-01': 'só', 'co-05': 'Deus', 'je-04': 'escada', 'ab-08': 'justiça', 'jo-12': 'paz',
      'jo-19': 'bem', 'mo-18': 'calareis', 'ed-02': 'vida', 'lv-03': 'Eclesiastes', 'lv-05': '1 Coríntios',
    }
    for (const [id, resp] of Object.entries(esperado)) {
      const q = getQuestion(id) as MultipleChoiceQuestion
      expect(q.options[q.answer], id).toBe(resp)
    }
    const ge09 = getQuestion('ge-09')
    expect(ge09?.type === 'truefalse' && ge09.answer).toBe(false)
  })
})
