# Masculino Tripo anterior (substituído em 15/12/2026)

GLBs alta/leve e máscaras do masculino Tripo anterior (versão mais pesada,
com o passe de aproximação de rosto), substituído pelo novo masculino gerado
por Matheus no Tripo a partir da referência perfeita de fundo branco — rosto
mais perto do estilo da feminina.

Voltar = copiar os 4 arquivos para `public/models/personagem/` e restaurar as
MEDIANAS masculinas anteriores em `src/character3d/gerado.ts`:

```ts
masculino: {
  pele: ['#a25f43', 138], tunica: ['#234e5b', 72], cabelo: ['#3f2010', 48],
  faixa: ['#633e28', 80], botas: ['#4a2915', 54], colete: ['#a68a70', 147],
  barra: ['#5f432e', 81], bolsa: ['#633920', 74],
}
```
