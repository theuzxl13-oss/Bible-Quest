# Masculino Tripo anterior (substituído em 17/12/2026)

GLBs alta/leve e máscaras do masculino Tripo de 15/12/2026 (com correção de
rosto assada em faixa de textura e afinação 0,88 no runtime), substituído
pelo masculino gerado por Matheus no Tripo a partir da referência no padrão
da feminina — corpo mais fino, profundidade igual à dela.

Voltar = copiar os 4 arquivos para `public/models/personagem/`, restaurar a
escala 0,88 em `montarGerado` e as MEDIANAS masculinas anteriores em
`src/character3d/gerado.ts`:

```ts
masculino: {
  pele: ['#a36f4a', 147], tunica: ['#164553', 62], cabelo: ['#3f2215', 50],
  faixa: ['#7c5537', 109], botas: ['#492611', 53], colete: ['#987e5e', 136],
  barra: ['#6e4725', 90], bolsa: ['#5b3018', 65],
}
```
