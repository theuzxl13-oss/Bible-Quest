# Bible Quest — Acabamento final dos personagens 3D

**Data:** 29/11/2026 · **Ramo:** `claude/bible-quest-android` · **Base:** `2b52471`

Rodada de acabamento: corrigir os três defeitos apontados no relatório anterior, sem nova remodelagem.

As imagens são renders reais do Blender 4.0 (Cycles, mesma luz de três pontos e câmera ortográfica para o antes e o depois) e capturas reais do jogo (Chromium com Playwright, WebGL por software).

## 1. Alterações realizadas

### 1.1 Cabelos (feminino e masculino)

**Causa.** Todos os cabelos passam por `unir_voxels` (`tools/personagem/modular/pecas.py`), em três passos:
1. A fusão por voxels deixa degraus de cerca de 2 mm.
2. A suavização simples (3 passos) encolhia o volume sem tirar o ruído.
3. A redução de triângulos deixava facetas.

No cabelo solto feminino, o empurrão por vértice para fora da túnica ainda criava ondulações nas costas.

**Correção:**
- Suavização **laplaciana com preservação de volume** depois da fusão. Tira o ruído fino dos voxels e os calombos da fusão, mas mantém o relevo largo das mechas, a silhueta e o volume.
- Relaxamento leve (laplaciano, 2 passos) **depois** da redução, contra as facetas e os triângulos esticados.
- Cabelo solto feminino: a região deslocada para fora da túnica é relaxada e depois volta a ficar no mínimo 5 mm por fora da túnica.
- Orelhas cobertas pelo cabelo solto (as pontas atravessavam na vista de perfil).
- Vale para todos os cabelos e barbas dos dois personagens. A forma e o desenho dos penteados não mudaram.

### 1.2 Nariz feminino (e o mesmo defeito, menor, no masculino)

**Diagnóstico.** Para cada face perto do nariz, foram medidas a cor da textura no centro da coordenada de textura, a orientação da normal e o espalhamento das coordenadas de textura.

- Textura e coordenadas de textura estavam corretas.
- Havia **faces com a normal virada para dentro** no alto das asas do nariz: 5 na feminina, 1 no masculino.
- A malha gerada por IA tem metade das faces com a orientação trocada. A correção por paridade de `refazer.py` falha nas dobras côncavas, e a escultura do nariz feminino acentuou a dobra.
- Como o material da pele desenha só a frente das faces, essas faces sumiam e deixavam ver o **interior escuro da cabeça**: eram as "manchas".

**Correção.**
- Uma passagem de consistência local das normais, só na cabeça, vira cada face cuja normal contradiz a das vizinhas.
- Em seguida, relaxa de leve **só os vértices dessas faces**, desfazendo a dobra.
- Foram corrigidas 137 faces na cabeça feminina, inclusive em orelhas e couro cabeludo.
- Olhos, boca, expressões, coordenadas de textura e pintura não mudaram.

### 1.3 Túnica feminina

Só com `feminino=True` (`tunica.py`):
- **ombros:** calota do ombro mais baixa (0,105 em vez de 0,13);
- **mangas:** mais justas, com menos sino;
- **tronco:** folga 30 % menor;
- **cintura:** marcada pelo cinto (folga de 5 mm em vez de 9 mm).

A saia evasê, os tecidos e os bordados foram preservados.

## 2. Comparações visuais reais

**Cabelo longo feminino** (frente, três quartos, perfil e costas):
![](evidencias/personagens-acabamento/feminina-cabelo-longo.jpg)

**Cabelo médio feminino:**
![](evidencias/personagens-acabamento/feminina-cabelo-medio.jpg)

**Masculino, cabelo curto:**
![](evidencias/personagens-acabamento/masculino-cabelo-curto.jpg)

**Masculino, cabelo médio com barba cheia:**
![](evidencias/personagens-acabamento/masculino-cabelo-medio-barba.jpg)

**Narizes** (frente, três quartos e de baixo):
![](evidencias/personagens-acabamento/narizes.jpg)

**Corpo inteiro: túnica e silhueta**, com os personagens lado a lado:
![](evidencias/personagens-acabamento/corpos.jpg)

**No jogo: escolha e Central** (qualidades alta e leve, feminina e masculino):
![](evidencias/personagens-acabamento/jogo-escolha-e-central.jpg)

**No jogo: guarda-roupa** (frente, perfil e costas). A primeira linha traz a feminina simples, com manto e acessórios, e com cabelo médio. A segunda traz o masculino, a feminina leve e o masculino leve:
![](evidencias/personagens-acabamento/jogo-guarda-roupa.jpg)

## 3. Tamanho dos arquivos e geometria

Os triângulos somam todas as peças opcionais; só uma parte aparece por vez.

| Arquivo | Antes | Depois | Triângulos (antes → depois) |
|---|---|---|---|
| `heroi-feminino.glb` | 2 539 580 B | 2 549 484 B (+0,4 %) | 138 656 → 138 464 |
| `heroi-feminino-leve.glb` | 1 739 156 B | 1 746 740 B (+0,4 %) | 84 853 → 84 701 |
| `heroi-masculino.glb` | 2 822 308 B | 2 808 088 B (−0,5 %) | 131 274 → 131 241 |
| `heroi-masculino-leve.glb` | 2 020 556 B | 2 008 784 B (−0,6 %) | 79 405 → 79 384 |

Preservado nos quatro arquivos:
- peças e malhas: 37 na feminina, 39 no masculino, com os mesmos nomes;
- o esqueleto e os pesos;
- os **6 clipes de animação** (Idle, Walk, Run, Victory, Greeting, Discovery);
- as **4 expressões** (Piscar, Sorriso, Surpresa, Alegria).

Nenhum ID, base, item ou chave de dados salvos mudou.

## 4. Resultados dos testes

| Verificação | Resultado |
|---|---|
| `npm run typecheck` | Sem erros |
| `npm test` | 27 arquivos, **303 testes passando** |
| Personagens, migração de saves e Central persistente (`personagem`, `personagens-refinamento`, `migracao-bases`, `central-persistente`, `central`) | **63 testes passando**. Conferem arquivos GLB, versão leve, peças, materiais, animações e expressões |
| `npm run build` | Concluído |
| Validação dos GLB (script de leitura do glTF) | 6 animações e 4 expressões em todos; normal e leve com as mesmas malhas |
| No jogo | Escolha, Central (alta e leve, os dois personagens) e guarda-roupa (com manto, faixa, bolsa, cajado, cabelo médio e versão leve) carregam e exibem só o personagem escolhido |

Nenhum teste foi alterado.

## 5. Critério de encerramento

| # | Critério | Situação |
|---|---|---|
| 1 | Cabelos sem calombos evidentes de frente, perfil e costas | **Atendido.** Superfície contínua; o relevo restante é o das mechas |
| 2 | Manchas das narinas corrigidas | **Atendido.** Causa real corrigida nos dois personagens |
| 3 | Túnica feminina com caimento satisfatório | **Atendido**, com ressalva (L2) |
| 4 | Identidades próprias mantidas | **Atendido** |
| 5 | Modelos normal e leve funcionando | **Atendido** |
| 6 | Integração estável | **Atendido** (Central e guarda-roupa) |
| 7 | Typecheck, testes e build | **Atendido** |

## 6. Limitações restantes

- **L1 — Coroa do cabelo longo feminino.** No alto da cabeça, junto à risca, há uma pequena área levemente áspera, visível só de costas e de perto em render. No jogo, no tamanho real, não aparece.
- **L2 — Túnica.** A parte de cima continua sendo o mesmo tipo de peça do masculino (túnica de mangas curtas): ombros mais naturais, mas sem corte de vestido próprio. Um corte feminino diferente seria uma peça nova, fora do escopo desta rodada.
- **L3 — Cabelo masculino curto.** Continua com o relevo de mechas do penteado original, agora sem os degraus finos. A nuca é a casca lisa do desenho original.
- **L4 — Testes em aparelho físico.** Desempenho e carregamento no Android ficam para a etapa de lançamento. O tamanho e a geometria são equivalentes aos de antes.

## 7. Conclusão

Os três defeitos foram corrigidos pela causa:
- superfície dos cabelos;
- normais invertidas no nariz;
- corte da túnica.

Os dois personagens mantêm identidade própria, e as versões normal e leve funcionam no jogo sem mudança de estrutura, de dados salvos ou de arquitetura. **Os modelos estão prontos para a próxima etapa (preparação do lançamento Android).** As limitações acima são de acabamento fino e não impedem o uso.
