import { Component, type ErrorInfo, type ReactNode } from 'react'

/**
 * Limite de erro do jogo (preparação da 1.0). Uma falha inesperada numa tela
 * (por exemplo, o 3D sem memória num aparelho mais simples) deixava a tela em
 * branco, sem saída. Agora aparece um painel com saída: voltar ao acampamento
 * ou recarregar o jogo. O progresso já fica salvo no aparelho a cada mudança.
 * O limite volta ao normal sozinho quando a rota muda.
 */
export class LimiteDeErro extends Component<{ children: ReactNode }, { erro: boolean }> {
  state = { erro: false }

  static getDerivedStateFromError() {
    return { erro: true }
  }

  componentDidCatch(erro: Error, info: ErrorInfo) {
    // só no console do aparelho (nada é enviado para fora)
    console.error('Bible Quest: erro na tela', erro, info.componentStack)
  }

  componentDidMount() {
    window.addEventListener('hashchange', this.aoMudarRota)
  }

  componentWillUnmount() {
    window.removeEventListener('hashchange', this.aoMudarRota)
  }

  aoMudarRota = () => {
    if (this.state.erro) this.setState({ erro: false })
  }

  render() {
    if (!this.state.erro) return this.props.children
    return (
      <main className="limite-erro" role="alert">
        <div className="panel stack center">
          <h1>Algo saiu do caminho</h1>
          <p>Esta tela teve um problema inesperado. Seu progresso está salvo neste aparelho.</p>
          <div className="row-actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn btn-gold" onClick={() => { window.location.hash = '#/painel'; this.setState({ erro: false }) }}>Voltar ao acampamento</button>
            <button type="button" className="btn btn-outline" onClick={() => window.location.reload()}>Recarregar o jogo</button>
          </div>
        </div>
      </main>
    )
  }
}
