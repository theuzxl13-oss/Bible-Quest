import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { LimiteDeErro } from '../components/LimiteDeErro'

function Quebra(): never {
  throw new Error('falha de teste')
}

describe('limite de erro (preparação da 1.0)', () => {
  it('uma falha numa tela mostra um painel com saída, não uma tela em branco', () => {
    const silencio = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<LimiteDeErro><Quebra /></LimiteDeErro>)
    expect(screen.getByRole('heading', { name: /algo saiu do caminho/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /voltar ao acampamento/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /recarregar o jogo/i })).toBeInTheDocument()
    expect(screen.getByText(/seu progresso está salvo/i)).toBeInTheDocument()
    silencio.mockRestore()
  })
})
