import { describe, expect, it } from 'vitest'
import { BOOKS } from '../data/bible/canon'
import { STORY_SEQUENCE, experiencesOf } from '../data/story'
import { QUESTIONS, questionsForExperience } from '../data/questions'
import { bookStatus, bookCompletion } from '../services/game/progression'
import { emptyProgress } from '../services/storage/repositories'

/*
 * Auditoria de conteúdo e progressão da versão 1.0 (preparação do lançamento Android).
 * Confere o estado do conteúdo como ele é: nada de livro marcado como concluído sem
 * todas as fases, nem fase sem perguntas.
 */
describe('conteúdo da versão 1.0', () => {
  it('66 livros; Pentateuco completo tem fases; os outros 61 seguem em preparação', () => {
    expect(BOOKS).toHaveLength(66)
    const comConteudo = BOOKS.filter((b) => experiencesOf(b.id).length > 0).map((b) => b.id)
    expect(comConteudo).toEqual(['genesis', 'exodo', 'levitico', 'numeros', 'deuteronomio'])
    const p = emptyProgress()
    expect(BOOKS.filter((b) => bookStatus(b, p) === 'em-preparacao')).toHaveLength(61)
  })

  it('um livro só fica concluído quando TODAS as fases dele estão concluídas', () => {
    const p = emptyProgress()
    const fases = experiencesOf('genesis')
    for (const e of fases.slice(0, -1)) p.experiences[e.id] = { completed: true, bestStars: 3, bestScore: 100, attempts: 1 }
    const genesis = BOOKS.find((b) => b.id === 'genesis')!
    expect(bookStatus(genesis, p)).toBe('em-andamento')
    p.experiences[fases.at(-1)!.id] = { completed: true, bestStars: 1, bestScore: 60, attempts: 1 }
    expect(bookStatus(genesis, p)).toBe('concluido')
    expect(bookCompletion('genesis', p).done).toBe(fases.length)
  })

  it('toda fase disponível tem perguntas com referência bíblica; ids de perguntas são únicos', () => {
    for (const e of STORY_SEQUENCE) {
      const qs = questionsForExperience(e.id)
      expect(qs.length, e.id).toBeGreaterThanOrEqual(5)
      for (const q of qs) expect(q.reference, q.id).toBeTruthy()
    }
    const ids = QUESTIONS.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
