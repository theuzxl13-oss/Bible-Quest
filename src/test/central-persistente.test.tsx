import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import * as THREE from 'three'
import {
  FORA_DA_TELA_MS, centralGuardada, centralPronta, chaveDaCentral, destruirCentral, estadoDaCentral, guardarCentral,
  invalidarSeOutraQualidade, reiniciarCicloParaTestes, type CentralRegistrada,
} from '../components/camp/cicloCentral'
import { geometriaPropria } from '../character3d/heroi'
import { liberarCena } from '../character3d/stage'

/*
 * CENTRAL 3D PERSISTENTE (docs/relatorios/CENTRAL_3D_PERSISTENTE.md)
 * Uma cena por sessão, reaproveitada entre visitas; destruída só quando não serve mais (chave,
 * qualidade, segundo plano por mais de 5 minutos, contexto perdido, saída da conta). A perda forçada
 * do contexto (que bloqueia a página) só acontece com o aplicativo fora da tela.
 * Recursos do personagem próprios de cada montagem, para nenhum renderizador antigo ficar preso.
 */

function cenaFalsa(pronta = true) {
  const c = { pausada: false, pronta, dispose: vi.fn(), pausar: vi.fn(() => (c.pausada = true)) }
  return c as CentralRegistrada & { pausada: boolean; dispose: ReturnType<typeof vi.fn>; pausar: ReturnType<typeof vi.fn> }
}
let visibilidade: DocumentVisibilityState = 'visible'
function mudarVisibilidade(v: DocumentVisibilityState) {
  visibilidade = v
  document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
  visibilidade = 'visible'
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibilidade)
})
afterEach(() => {
  reiniciarCicloParaTestes()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('chave da Central', () => {
  it('muda só com o que exige reconstruir o cenário', () => {
    const k = chaveDaCentral('alta', false, ['jarros', 'poco'], true)
    expect(k).toBe('alta|normal|jarros,poco|bau')
    expect(chaveDaCentral('leve', false, ['jarros', 'poco'], true)).not.toBe(k)
    expect(chaveDaCentral('alta', true, ['jarros', 'poco'], true)).not.toBe(k)
    expect(chaveDaCentral('alta', false, ['jarros'], true)).not.toBe(k)
    expect(chaveDaCentral('alta', false, ['jarros', 'poco'], false)).not.toBe(k)
  })
})

describe('registro: uma cena por sessão', () => {
  it('a mesma chave reaproveita a cena (nada é recriado na navegação)', () => {
    const cena = cenaFalsa()
    const k = chaveDaCentral('alta', false, [], false)
    guardarCentral(k, cena, null)
    for (let i = 0; i < 24; i++) expect(centralGuardada(k)).toBe(cena)
    expect(centralPronta(k)).toBe(true)
    expect(cena.dispose).not.toHaveBeenCalled()
    expect(estadoDaCentral()).toMatchObject({ criadas: 1, reaproveitadas: 24, destruidas: 0 })
  })

  it('chave diferente destrói a cena antiga sem perder o contexto à força (a página está na tela)', () => {
    const antiga = cenaFalsa()
    guardarCentral('alta|normal||sem-bau', antiga, null)
    expect(centralGuardada('alta|normal||bau')).toBeNull()
    expect(antiga.dispose).toHaveBeenCalledWith({ perderContexto: false })
    expect(estadoDaCentral()).toMatchObject({ existe: false, destruidas: 1, ultimoMotivo: 'chave' })
  })

  it('cena ainda sem personagem não conta como pronta (a volta mostra "Montando…")', () => {
    guardarCentral('k', cenaFalsa(false), null)
    expect(centralPronta('k')).toBe(false)
    expect(centralPronta('outra')).toBe(false)
  })

  it('trocar a qualidade ou o movimento reduzido nas Configurações destrói na hora', () => {
    const cena = cenaFalsa()
    guardarCentral(chaveDaCentral('alta', false, ['poco'], false), cena, null)
    invalidarSeOutraQualidade('alta', false)
    expect(cena.dispose).not.toHaveBeenCalled()
    invalidarSeOutraQualidade('alta', true)
    expect(cena.dispose).toHaveBeenCalledTimes(1)
    expect(estadoDaCentral().ultimoMotivo).toBe('qualidade')
  })

  it('contexto WebGL derrubado pelo sistema: a cena é destruída (e recriada na próxima visita)', () => {
    const cena = cenaFalsa()
    const canvas = document.createElement('canvas')
    guardarCentral('k', cena, canvas)
    canvas.dispatchEvent(new Event('webglcontextlost'))
    expect(cena.dispose).toHaveBeenCalledWith({ perderContexto: false })
    expect(estadoDaCentral()).toMatchObject({ existe: false, ultimoMotivo: 'contexto-perdido' })
  })
})

describe('segundo plano', () => {
  it('mais de 5 minutos fora da tela: destrói e libera a GPU na hora (ninguém está vendo o bloqueio)', () => {
    vi.useFakeTimers()
    const cena = cenaFalsa()
    guardarCentral('k', cena, null)
    cena.pausar()
    mudarVisibilidade('hidden')
    vi.advanceTimersByTime(FORA_DA_TELA_MS - 1000)
    expect(cena.dispose).not.toHaveBeenCalled()
    vi.advanceTimersByTime(2000)
    expect(cena.dispose).toHaveBeenCalledWith({ perderContexto: true })
    expect(estadoDaCentral().ultimoMotivo).toBe('segundo-plano')
  })

  it('voltar antes de 5 minutos não destrói', () => {
    vi.useFakeTimers()
    const cena = cenaFalsa()
    guardarCentral('k', cena, null)
    mudarVisibilidade('hidden')
    vi.advanceTimersByTime(60_000)
    mudarVisibilidade('visible')
    vi.advanceTimersByTime(FORA_DA_TELA_MS)
    expect(cena.dispose).not.toHaveBeenCalled()
  })

  it('processo congelado (temporizador atrasado): na volta, destrói se a cena estava pausada; se estava na tela, mantém', () => {
    vi.useFakeTimers()
    const pausada = cenaFalsa()
    guardarCentral('k', pausada, null)
    pausada.pausar()
    mudarVisibilidade('hidden')
    vi.setSystemTime(Date.now() + FORA_DA_TELA_MS + 1000) // relógio andou, temporizador não disparou
    mudarVisibilidade('visible')
    expect(pausada.dispose).toHaveBeenCalledWith({ perderContexto: false })

    const naTela = cenaFalsa()
    guardarCentral('k2', naTela, null)
    mudarVisibilidade('hidden')
    vi.setSystemTime(Date.now() + FORA_DA_TELA_MS + 1000)
    mudarVisibilidade('visible')
    expect(naTela.dispose).not.toHaveBeenCalled()
  })
})

describe('saída da conta', () => {
  it('o vigia destrói a cena quando o perfil some', async () => {
    const jogo = { profile: { id: 'p' } as unknown, settings: { graphics: 'alta', reduceMotion: false } }
    vi.doMock('../state/GameContext', () => ({ useGame: () => jogo }))
    vi.doMock('../character3d/quality', () => ({ resolveQuality: () => 'alta' }))
    const { VigiaCentral } = await import('../components/camp/VigiaCentral')
    const cena = cenaFalsa()
    guardarCentral(chaveDaCentral('alta', false, [], false), cena, null)
    const { rerender } = render(<VigiaCentral />)
    expect(cena.dispose).not.toHaveBeenCalled()
    jogo.profile = null
    rerender(<VigiaCentral />)
    expect(cena.dispose).toHaveBeenCalledTimes(1)
    expect(estadoDaCentral().ultimoMotivo).toBe('saiu-da-conta')
    vi.doUnmock('../state/GameContext')
    vi.doUnmock('../character3d/quality')
  })

  it('destruir sem cena guardada não faz nada', () => {
    expect(() => destruirCentral('saiu-da-conta')).not.toThrow()
    expect(estadoDaCentral().destruidas).toBe(0)
  })
})

describe('recursos próprios de cada personagem', () => {
  it('geometria própria: objeto novo com os MESMOS dados (sem duplicar memória) e descarte independente', () => {
    const g = new THREE.BoxGeometry(1, 1, 1)
    g.morphAttributes.position = [g.attributes.position.clone()]
    g.addGroup(0, 6, 1)
    const n = geometriaPropria(g)
    expect(n).not.toBe(g)
    expect(n.attributes.position).toBe(g.attributes.position)
    expect(n.index).toBe(g.index)
    expect(n.morphAttributes.position?.[0]).toBe(g.morphAttributes.position?.[0])
    expect(n.groups.at(-1)).toMatchObject({ start: 0, count: 6, materialIndex: 1 })
    // o ouvinte que um renderizador põe na geometria própria sai com ela; a original não é avisada
    const naOriginal = vi.fn()
    const naPropria = vi.fn()
    g.addEventListener('dispose', naOriginal)
    n.addEventListener('dispose', naPropria)
    n.dispose()
    expect(naPropria).toHaveBeenCalledTimes(1)
    expect(naOriginal).not.toHaveBeenCalled()
  })

  it('textura própria: clone sobre a mesma imagem (Source), descarte independente', () => {
    const t = new THREE.Texture()
    const c = t.clone()
    expect(c).not.toBe(t)
    expect(c.source).toBe(t.source)
    const naOriginal = vi.fn()
    t.addEventListener('dispose', naOriginal)
    c.dispose()
    expect(naOriginal).not.toHaveBeenCalled()
  })

  it('liberarCena descarta geometrias, materiais e texturas da cena', () => {
    const cena = new THREE.Scene()
    const tex = new THREE.Texture()
    const geo = new THREE.PlaneGeometry()
    const mat = new THREE.MeshBasicMaterial({ map: tex })
    cena.add(new THREE.Mesh(geo, mat))
    const avisos = { geo: vi.fn(), mat: vi.fn(), tex: vi.fn() }
    geo.addEventListener('dispose', avisos.geo)
    mat.addEventListener('dispose', avisos.mat)
    tex.addEventListener('dispose', avisos.tex)
    liberarCena(cena)
    expect(avisos.geo).toHaveBeenCalledTimes(1)
    expect(avisos.mat).toHaveBeenCalledTimes(1)
    expect(avisos.tex).toHaveBeenCalledTimes(1)
  })
})
