import type { CSSProperties } from 'react'

/*
 * Acabamento madeira/pergaminho das telas de criação (redesign visual):
 * faixa bordada vinho e ouro, a mesma do personagem, como divisor decorativo.
 * É só decoração (aria-hidden) e não carrega texto, para o alto contraste
 * continuar mandando nas superfícies com leitura.
 */
export function FaixaBordada({ style }: { style?: CSSProperties }) {
  return (
    <div
      aria-hidden="true"
      style={{
        height: 10,
        width: 'min(420px, 100%)',
        borderRadius: 999,
        background:
          'repeating-linear-gradient(45deg, #7e2f35 0 10px, #e2bf6e 10px 12px, #5e3a1c 12px 22px, #e2bf6e 22px 24px)',
        boxShadow: 'inset 0 0 0 1px rgba(59,36,20,.5), 0 2px 5px rgba(59,36,20,.3)',
        ...style,
      }}
    />
  )
}
