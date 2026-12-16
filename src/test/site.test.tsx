import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import SiteHome from '../pages/SiteHome'
import { GameProvider } from '../state/GameContext'
import { createLocalServices } from '../services'
import { MemoryStore } from '../services/storage/keyValueStore'

const raiz = join(__dirname, '..', '..')
const ler = (p: string) => readFileSync(join(raiz, p), 'utf8')

function renderSite() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <GameProvider services={createLocalServices(new MemoryStore())}>
        <Routes>
          <Route index element={<SiteHome />} />
          <Route path="boas-vindas" element={<h1>Boas-vindas ao jogo</h1>} />
        </Routes>
      </GameProvider>
    </MemoryRouter>,
  )
}

describe('site público de apresentação', () => {
  it('apresenta o jogo, os modos, Android em breve e contato sem link falso da loja', () => {
    renderSite()
    expect(screen.getByRole('heading', { name: 'Bible Quest', level: 1 })).toBeInTheDocument()
    expect(screen.getByText(/jogar direto no navegador/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /avance livro por livro/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /teste o que você sabe/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /em breve na google play/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'questbible01@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:questbible01@gmail.com',
    )
    expect(screen.getByRole('link', { name: /política de privacidade/i }).getAttribute('href')).toMatch(/^\.?\/?privacidade\/$/)
    expect(document.body.innerHTML).not.toContain('play.google.com')
    // nesta versão o personagem é fixo: o site não promete troca de roupa/cabelo/cores
    expect(screen.getByText(/escolha entre o personagem masculino e o feminino e dê um nome/i)).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/personalize cabelo|roupas e acessórios|guarda-roupa/i)
  })

  it('Jogar agora entra no fluxo atual do jogo', async () => {
    const user = userEvent.setup()
    renderSite()
    await user.click(screen.getAllByRole('link', { name: /jogar agora/i })[0])
    expect(await screen.findByRole('heading', { name: 'Boas-vindas ao jogo' })).toBeInTheDocument()
  })

  it('o modo site é separado: prévia, Android e build padrão mantêm a entrada do jogo', () => {
    const vite = ler('vite.config.ts')
    const app = ler('src/App.tsx')
    const pkg = JSON.parse(ler('package.json'))
    expect(pkg.scripts['build:site']).toBe('tsc -b && vite build --mode site')
    expect(vite).toContain("const site = mode === 'site'")
    expect(vite).toContain('__SITE__: JSON.stringify(site)')
    expect(app).toContain("const SiteHome = __SITE__ ? lazy(() => import('./pages/SiteHome')) : () => null")
    expect(app).toContain('{!__SITE__ && <Route index element={<Welcome />} />}')
  })
})
