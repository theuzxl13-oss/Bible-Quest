# Bible Quest — Remodelagem da personagem feminina

**Data:** 29/11/2026 · **Ramo:** `claude/bible-quest-android` · **Base:** `2d1d2dc`

Todas as imagens deste relatório são capturas reais. Há dois tipos:

- **Renders do modelo:** Blender 4.0, Cycles, luz de três pontos, câmera ortográfica.
- **Capturas do jogo:** Chromium com Playwright, renderização WebGL por software.

---

## 1. O que foi remodelado

A feminina anterior lia como uma criança com o rosto do masculino. A auditoria mediu três causas:

- **Proporção da cabeça.** A cabeça ocupava 22 % da altura (0,365 m em 1,64 m); no masculino são 17 % (0,30 m em 1,72 m).
- **Rosto.** Era redondo e largo, com nariz grande, crânio alto e olhos baixos no rosto.
- **Cabelo longo.** Tinha volume de "capacete", franja reta serrilhada com uma faixa escura por baixo e pontas em placas.
- **Túnica.** Era o mesmo tubo reto do masculino.

O que foi feito, em ordem de prioridade:

| Prioridade | Remodelagem |
|---|---|
| 1. Rosto e identidade | Terço inferior do rosto alongado (×1,09) e crânio mais baixo (×0,92), que dão proporção de jovem adulta em vez de criança. Maxilar e queixo afinados (rosto oval com queixo definido), bochechas mais finas, nariz menor e mais fino. Pintura própria: lábios mais cheios e rosados com arco do cupido, sombra suave nas pálpebras, cílios marcados com cinco fios no canto externo, olhos 10 % maiores e blush. A pele que cobre os traços antigos agora usa o tom real do rosto, o que tira os halos claros em volta dos olhos |
| 2. Proporções e corpo | Cabeça reduzida a 0,86, em torno da base do pescoço, e pescoço mais fino. O esqueleto, os pesos e as UVs não mudam; as medidas do rosto (olhos, boca, sobrancelhas) são transformadas junto, para expressões, sobrancelhas e sardas continuarem no lugar |
| 3. Cabelo e silhueta | Cabelos **longo** e **médio** da feminina refeitos como forma desenhada, em vez de mechas aleatórias. A **calota** acompanha o crânio, com risca lateral, franja varrida em diagonal até a têmpora (testa à mostra), relevo de mechas e topo sem calombo. A **cortina** desce dos lados emoldurando o rosto até o queixo e depois recua para trás dos ombros (sem "asas" nem prateleira), caindo pelas costas com pontas irregulares em V. No fim, uma passagem coloca o cabelo **por fora da túnica** e da gola, com deslocamento suave |
| 4. Roupas | Túnica feminina mais justa no corpo (cintura mais marcada) e saia **evasê**. Mantos, cintos, bolsa, cajado e todos os acessórios continuam funcionando, porque são gerados sobre o corpo novo |
| 5. Materiais e acabamento | Os mesmos materiais e texturas de tecido do masculino (linho, lã, couro, corda, bordado). Cabelo com textura de fios seguindo as linhas de fluxo do penteado novo |

## 2. Arquivos 3D modificados

| Arquivo | Situação |
|---|---|
| `public/models/personagem/heroi-feminino.glb` | Regenerado: 2 575 876 → **2 539 580 bytes** |
| `public/models/personagem/heroi-feminino-leve.glb` | Regenerado: 1 767 576 → **1 739 156 bytes** |
| `public/models/personagem/heroi-masculino*.glb` | **Não alterados** |
| `public/models/personagem/LICENCAS.md` | Origem, ferramenta, data e licença registradas |

Scripts do processo de geração (Blender sem interface, reproduzível com `tools/personagem/modular/montar.sh feminino`):

| Script | Mudança |
|---|---|
| `tools/personagem/modular/feminina.py` | **Novo.** Redução da cabeça, proporção do rosto e escultura do rosto |
| `tools/personagem/modular/pintar.py` | Pintura feminina (só nos trechos `fem`) |
| `tools/personagem/modular/pecas.py` | Aplica `feminina.py`; cabelo solto desenhado (`cabelo_solto_fem`); cabelo por fora da túnica. O masculino não passa por nenhum desses trechos |
| `tools/personagem/modular/tunica.py` | Caimento e evasê da saia só com `feminino=True` |

O masculino não precisou de nenhuma mudança para a integração.

## 3. Identidade visual da personagem

- **Rosto:** oval, queixo fino e definido, olhos grandes com cílios, lábios rosados, blush suave. É uma jovem adulta estilizada: não infantil e sem anatomia realista adulta.
- **Silhueta:** cabeça proporcional, ombros e pescoço finos, cabelo longo caindo pelas costas, saia evasê. De longe já não se confunde com o masculino (cabeça grande, cabelo curto, túnica reta).
- **Cabelo:** risca lateral, franja varrida, mechas que emolduram o rosto.
- **Estilo:** a mesma linguagem do masculino (mesmos tecidos, bordados, luz e tons), como personagem do mesmo jogo.

![Rosto: antes, depois e masculino](evidencias/personagem-feminina/rosto-antes-depois-masculino.jpg)

![Corpo inteiro: antes, depois e masculino](evidencias/personagem-feminina/corpo-antes-depois-masculino.jpg)

## 4. Diferenças em relação ao modelo anterior

| Aspecto | Antes | Depois |
|---|---|---|
| Altura da cabeça (base do pescoço ao topo) / altura total | 22 % | ~17 % (0,268 m em 1,55 m), como o masculino |
| Rosto | Redondo, queixo largo, nariz grande | Oval, queixo fino, nariz menor, terço inferior mais longo |
| Lábios e olhos | Lábios quase sem cor; cílios finos | Lábios cheios e rosados; cílios e sombra nas pálpebras |
| Halos em volta dos olhos | Visíveis | Removidos |
| Cabelo longo | Capacete, franja reta serrilhada com faixa escura, pontas em placa | Risca lateral, franja varrida, cortina emoldurando o rosto, pontas em V, por fora da túnica |
| Túnica | Tubo reto (igual ao masculino) | Corpo mais justo e saia evasê |
| Esqueleto, animações, expressões, peças, IDs | — | **Iguais** (37 malhas, 6 animações, 4 expressões, mesmos nomes de peças e materiais) |

## 5. Versões normal e leve

Os triângulos somam todas as peças opcionais (7 cabelos, roupas e acessórios); só uma parte aparece por vez.

| Modelo | Triângulos (todas as peças) | Texturas | Animações | Arquivo comprimido |
|---|---|---|---|---|
| Feminina normal — antes | 137 816 | 19 | 6 | 2,58 MB |
| **Feminina normal — depois** | **138 656** | 19 | 6 | **2,54 MB** |
| Feminina leve — antes | 84 432 | 19 | 6 | 1,77 MB |
| **Feminina leve — depois** | **84 853** | 19 | 6 | **1,74 MB** |
| Masculino normal (referência) | 131 274 | 21 | 6 | 2,82 MB |
| Masculino leve (referência) | 79 405 | 21 | 6 | 2,02 MB |

- O orçamento é o mesmo de antes e equivalente ao do masculino.
- A versão leve sai da mesma malha, com metade dos triângulos nas peças e texturas reduzidas, e mantém a identidade: mesmo rosto, cabelo e silhueta.
- O carregamento continua pelo mesmo caminho (WebGL, compressão meshopt).

![Central, qualidade leve](evidencias/personagem-feminina/jogo-02-central-leve-f.jpg)

## 6. Capturas reais da personagem integrada ao jogo

**Escolha de personagem** (os dois cartões, só masculino e feminino):

![Escolha](evidencias/personagem-feminina/jogo-01-escolha.jpg)

**Central 3D.** Feminina em qualidade alta, masculino para comparação, e a feminina anterior:

![Central feminina](evidencias/personagem-feminina/jogo-02-central-alta-f.jpg)
![Central masculino](evidencias/personagem-feminina/jogo-02-central-alta-m.jpg)
![Central feminina antes](evidencias/personagem-feminina/jogo-central-feminina-antes.jpg)

**Guarda-roupa: frente, perfil e costas.** As linhas são:
1. feminina simples;
2. feminina com manto, faixa dourada, bolsa e cajado;
3. feminina com cabelo médio;
4. masculino;
5. feminina em qualidade leve.

![Guarda-roupa](evidencias/personagem-feminina/jogo-guarda-roupa-vistas.jpg)

**Rostos no jogo.** Feminina na Central, feminina no guarda-roupa e masculino:

![Rostos](evidencias/personagem-feminina/jogo-rostos.jpg)

**Animações:**
- Central: a pose parada viva com o movimento reduzido apareceu nas capturas.
- Caminhada, corrida, comemoração, aceno e descoberta usam o mesmo esqueleto e os mesmos clipes; os testes conferem os 6 clipes e as 4 expressões nos dois arquivos.
- A vista de três quartos está nas renders do modelo (seção 3).

## 7. Resultados dos testes

| Verificação | Resultado |
|---|---|
| `npm run typecheck` | Sem erros |
| `npm test` | **27 arquivos, 303 testes, todos passando** |
| Testes de personagem, migração de bases e Central (`personagem`, `personagens-refinamento`, `migracao-bases`, `central-persistente`, `central`) | **63 testes passando**. Conferem peças, materiais, animações, expressões, versão leve, arquivos dos modelos e Central persistente |
| `npm run build` | Concluído |
| Modelos normal e leve no jogo | Carregam na escolha, na Central (alta e leve) e no guarda-roupa (frente, perfil e costas, com manto e acessórios) |

**Dados salvos.** Nenhum ID, chave de armazenamento, base ou item mudou. Perfis femininos salvos continuam com o que escolheram (cabelo, cores, roupas) e só passam a ver o modelo novo.

Nenhum teste foi alterado nesta etapa.

## 8. Commits

| Commit | Conteúdo |
|---|---|
| `ff5ddea` | Scripts da remodelagem (em andamento; só ferramentas) |
| `8dee0ad` | Personagem remodelada: modelos normal e leve, scripts finais, `LICENCAS.md` |
| *(este relatório)* | Relatório e evidências |

Todos com `[skip ci]`. Sem merge, sem APK, sem publicação e sem mudanças no site oficial, nas telas, no mapa, na progressão ou no conteúdo.

## 9. Limitações que ainda existem

Uma avaliação sincera.

**L1 — Acabamento do cabelo ainda não é de nível comercial.**
- A forma e a silhueta estão certas.
- A superfície gerada por fusão de voxels tem calombos e pequenas irregularidades, visíveis de perto (perfil e costas).
- O cabelo masculino atual tem o mesmo tipo de limitação.

**L2 — Rosto herdado da malha gerada por IA (TRELLIS).**
- A escultura muda proporções e forma, mas a malha de base continua com resolução limitada no rosto.
- Restam pequenas manchas escuras nas narinas.

**L3 — Túnica.**
- A parte de cima ainda é larga nos ombros (o mesmo corte do masculino, mais justo).
- Não há decote nem corte de vestido feminino próprio.

**L4 — Testes em aparelho físico.**
- Desempenho no Android e tempo de carregamento real ainda não foram medidos.
- O tamanho e a quantidade de triângulos são equivalentes aos de antes.

**L5 — Medidas da prévia.**
- A renderização WebGL por software deixa as capturas do jogo mais lavadas que num aparelho.

**Alternativa recomendada para o nível comercial**, sem mudar o código do jogo, porque o contrato do modelo está documentado em `tools/personagem/README.md`:

1. Encomendar a um modelador 3D (ou gerar com uma ferramenta de imagem para 3D de qualidade maior) uma cabeça e cabelo esculpidos à mão para a feminina, e de preferência também para o masculino.
2. Manter o esqueleto, os nomes de peças `<tipo>__<peça>`, as 6 animações e as 4 expressões.
3. Encaixar no processo atual, que já faz roupas, acessórios, versão leve e compressão. Os scripts desta etapa (proporções, pintura e túnica) continuam valendo como base.
