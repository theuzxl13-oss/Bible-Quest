# Fidelidade ao conceito — personagem chibi em GLB real

Transforma os modelos modulares (`../modular/`) nas proporções da
imagem-conceito aprovada: cabeça grande (~1/3 da altura), corpo pequeno,
rosto suave de olhos grandes, faixa tecida vinho, colete bege, bolsa
transversal, botas de cano alto e túnica com bordado. Nada da imagem-conceito
é embutido: é geometria, esqueleto, animações e texturas de verdade no GLB,
e o jogo carrega esse GLB em `src/character3d/runtime.ts` (`montar`), com o
personagem procedural apenas como reserva se o arquivo falhar.

## Como regenerar

Requisitos: Python 3 com numpy e Pillow, Node.js (o `gltfpack` é baixado
pelo `npx`, como no resto do pipeline). Sem Blender nesta etapa.

```bash
# 1. modelos modulares de origem (Blender) — ou restaure os GLB do Git
tools/personagem/modular/montar.sh
# 2. deformação chibi + peças novas + rosto repintado (sobrescreve os GLB)
python3 tools/personagem/fidelidade/transformar.py
# 3. conferência estrutural e prévia em CPU (frente/lado, sem navegador)
python3 tools/personagem/fidelidade/validar.py --previa /tmp/previa \
  public/models/personagem/heroi-feminino.glb \
  public/models/personagem/heroi-masculino.glb
```

`transformar.py` recusa rodar sobre um GLB já transformado (marca
`extras.fidelidade` na cena): a deformação não é idempotente. Para iterar,
guarde cópias dos GLB de origem e use `--origem DIR --destino DIR`.

## Método

- Deformação suave ancorada nos marcos do próprio esqueleto (tornozelo,
  joelho, raiz, cintura, peito, pescoço, cabeça, topo), aplicada a posições,
  normais, morph targets, juntas, matrizes inversas de bind e à translação
  animada da raiz. Rotações, pesos, UVs, peças nomeadas e materiais ficam
  intactos: personalização, animações (Idle/Walk/Run/Victory/Greeting/
  Discovery) e expressões (Piscar/Sorriso/Surpresa/Alegria) são as mesmas.
- Acessórios de mão são escalados rigidamente em torno da mão (o cajado não
  estica); bainha da túnica sobe para a canela e as tranças vêm para a
  frente dos ombros.
- Peças novas no GLB: `Faixa_cabeca` (faixa vinho, textura gerada no script)
  e `Colete` (colete bege aberto do ombro ao quadril, acabamento bordado),
  visíveis nas mesmas exceções estruturais do procedural (colete sem manto;
  faixa sem lenço, louros ou capuz); `Botas` ganham cano com dobra e
  biqueira; `Bolsa` maior, na frente do quadril, com alça transversal larga,
  aba e fivela; `Cabelo_tranca` ganha duas tranças segmentadas na frente dos
  ombros (a do modelo é única e atrás).
- Rosto repintado na textura da pele (pele limpa, clara e quente; olhos
  grandes com esclera, íris castanha, brilho, cílios e sobrancelhas;
  bochechas, sardas sutis e lábios suaves) rasterizando o Corpo no espaço
  UV, a partir das medidas de `../modular/rosto-<corpo>.json`; cabelos com
  volume e sombras levantadas (castanho legível, não capacete preto).
- Rodada `chibi-2` (polimento sobre a captura real): corpo mais alto/estreito
  e cabeça redonda; corrigido o UV inteiro (`v=1` virava 0 e a faixa
  amostrava só a borda dourada da textura — lia branca/clara); faixa vinho
  fixa no material e no jogo, sem tingimento pela cor do cinto/barra;
  retrato do HUD enquadrado na junta da cabeça (`enquadramentoFoto` em
  `src/character3d/runtime.ts`), com o rosto grande.
- Otimização: pele em 1536px (alta) e 1024px (leve), texturas reencodadas e
  recompressão meshopt do pipeline (`-cc -kn -km -ke -vp 14 -vt 12`). Os
  quatro arquivos finais são menores que os de origem.

## Limitações honestas

É uma deformação dos modelos modulares existentes, não uma escultura nova:
o rosto mantém a topologia adulta (nariz e orelhas proporcionais ao modelo
base), o cabelo continua o esculpido modular e o colete é uma casca sobre a
túnica. Chegar ao acabamento da imagem-conceito (pele, fios, tecido) exigiria
modelos novos de artista ou geração 3D dedicada.
