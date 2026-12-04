# Bible Quest 1.0.0 — Recursos visuais da página na Google Play

**Data:** 01/12/2026
**Branch:** `claude/google-play-recursos`, criada a partir de `claude/bible-quest-android` (`2049403`). Não toca na `main`.
**Arquivos:** `docs/lancamento/google-play/` (pastas `icone/`, `destaque/` e `capturas/`, mais `previa/` para revisão).
**Código do jogo:** nenhuma alteração. Nada muda em `src/`, `public/` ou `android/`.

**Diferença em relação a `claude/bible-quest-android`:** 31 arquivos (`git diff --name-status claude/bible-quest-android...claude/google-play-recursos`). São 29 novos e 2 alterados:

| Grupo | Arquivos | Tipo |
|---|---|---|
| `README.md` (linha no "Histórico de atualizações") e `CHANGELOG.md` (entrada desta entrega) | 2 | alterados |
| `.github/workflows/capturas-google-play.yml` | 1 | novo |
| `tools/google-play/`: `LEIAME.md`, `icone.cjs`, `personagem.cjs`, `destaque.cjs` e `capturas-emulador.cjs` | 5 | novos |
| `docs/lancamento/google-play/icone/` | 1 | novo |
| `docs/lancamento/google-play/destaque/` | 1 | novo |
| `docs/lancamento/google-play/capturas/`: 7 PNG, `capturas.json` e `apk-badging.txt` | 9 | novos |
| `docs/lancamento/google-play/previa/`: 7 miniaturas, a prancha, a prévia do ícone e a do destaque | 10 | novos |
| `docs/relatorios/RECURSOS_GOOGLE_PLAY.md` e `.pdf` | 2 | novos |

## 1. Resumo

| Arquivo | Dimensões | Formato | Tamanho | Finalidade | Exigência da Google Play | Situação |
|---|---|---|---|---|---|---|
| `icone/bible-quest-icone-512.png` | 512 × 512 | PNG RGBA (32 bits) | 73 KB | Ícone do app na loja | 512 × 512, PNG 32 bits, até 1 MB | ✅ |
| `destaque/bible-quest-destaque-1024x500.png` | 1024 × 500 | PNG RGB (24 bits) | 532 KB | Imagem de destaque | 1024 × 500, JPEG ou PNG 24 bits | ✅ |
| `capturas/01-central.png` | 1080 × 1920 | PNG RGB (24 bits) | 958 KB | Central do Jogador | 2 a 8 capturas; lado entre 320 e 3840 px; lado maior até 2 × o menor | ✅ (9:16) |
| `capturas/02-historia-mapa.png` | 1080 × 1920 | PNG RGB | 1595 KB | Modo História: mapa de Gênesis | idem | ✅ |
| `capturas/03-fase.png` | 1080 × 1920 | PNG RGB | 898 KB | Fase 1, "A criação do mundo" | idem | ✅ |
| `capturas/04-quiz.png` | 1080 × 1920 | PNG RGB | 384 KB | Desafio da fase 1, primeira pergunta | idem | ✅ |
| `capturas/05-personagem.png` | 1080 × 1920 | PNG RGB | 544 KB | Guarda-roupa, personalização | idem | ✅ |
| `capturas/06-biblioteca.png` | 1080 × 1920 | PNG RGB | 341 KB | Biblioteca bíblica | idem | ✅ |
| `capturas/07-quiz-mapa.png` | 1080 × 1920 | PNG RGB | 734 KB | Modo Quiz: Caminho dos Escribas | idem | ✅ |

**Validação de todos os arquivos (Pillow):**
- integridade confirmada (`verify`);
- dimensões e modo de cor conferidos;
- proporção das capturas: 1,778 (9:16);
- proporção da imagem de destaque: 2,048, que é a exigida (1024 × 500).

Impressões digitais (SHA-256, 16 primeiros caracteres):

| Arquivo | SHA-256 |
|---|---|
| ícone | `4214a2d60715bad5` |
| destaque | `9bdbd245a01a8316` |
| 01-central | `85dab0d152572dc5` |
| 02-historia-mapa | `7251eca77a0afea0` |
| 03-fase | `0b59ea189af2a229` |
| 04-quiz | `ba4576962f9ae654` |
| 05-personagem | `d47715ae21fd8dfc` |
| 06-biblioteca | `f8699871504e0f38` |
| 07-quiz-mapa | `e5a3b1e556c8eda4` |

## 2. Ícone

![Prévia do ícone](../lancamento/google-play/previa/icone-previa.png)

- **Fonte:** `tools/android/icone-frente.svg`, a fonte oficial em vetor.
- **Composição:** a **mesma** do ícone do lançador (`tools/android/gerar-recursos.cjs`): fundo terra-900 `#22160D` e a área visível do ícone adaptativo (72 de 108 dp).
- **Formato:** quadrado e sem cantos arredondados. A Google Play aplica a máscara dela. A prévia acima simula a máscara arredondada e a circular em 192, 128 e 64 px.
- **Conferência:** comparado ao `ic_launcher.png` do app (xxxhdpi, 192 px), a diferença média no centro é de 2,4/255, só por causa da reamostragem. O desenho, as cores e o enquadramento são os mesmos.
- **Ferramenta:** `tools/google-play/icone.cjs`, que renderiza o SVG no Chromium; depois o PNG é convertido para RGBA com o Pillow.

## 3. Imagem de destaque

![Imagem de destaque](../lancamento/google-play/destaque/bible-quest-destaque-1024x500.png)

- **Fundo:** o mapa original do Jardim do Éden (`public/mapas/genesis/eden.webp`, criado pelo projeto e com licença própria em `public/mapas/LICENCAS.md`). Usei a faixa entre y 800 e 1327: a árvore da vida com os frutos dourados, o caminho, o rio e a ponte.
- **Personagem:** a personagem feminina com o **modelo 3D final** (`public/models/personagem/heroi-feminino.glb`). Foi renderizada pelo **renderizador do próprio jogo** (`snapshot`, de `src/character3d/runtime.ts`), na qualidade alta, na pose parada e com as roupas iniciais da personagem-base "Feminino": túnica azul, cinto de corda e bolsa.
- **Título:** "Bible Quest" na fonte **Cinzel**, a mesma do jogo, com o ícone oficial e a frase "Uma jornada pelas Escrituras", que já é o título do app e do site.
- **Conteúdo:** não há guerra, sangue nem violência. Também não mostra nenhum recurso que não exista na 1.0.0: não há botões, números nem promessas.
- **Ferramentas:** `tools/google-play/personagem.cjs` e `tools/google-play/destaque.cjs`. A página auxiliar usada para chamar o renderizador fica fora do repositório (descrita no topo do script).

## 4. Capturas de tela

![Capturas](../lancamento/google-play/previa/capturas-prancha.jpg)

**Origem (todas reais):**
- APK compilado a partir deste commit, com o mesmo `npm run build:android` do lançamento;
- `aapt2 dump badging`: `package: name='com.kzanntech.biblequest' versionCode='1' versionName='1.0.0' … compileSdkVersion='36'` (arquivo `capturas/apk-badging.txt`);
- emulador **Android 16 (API 36)**, perfil `pixel_2`: **1080 × 1920 px, densidade 420** (`capturas/capturas.json`);
- fluxo `.github/workflows/capturas-google-play.yml`, [execução 46725875097](https://github.com/theuzxl13-oss/Bible-Quest/actions/runs/46725875097), commit `61465ff`, script `tools/google-play/capturas-emulador.cjs`.

**Dados de teste (legítimos):**
- A jogadora foi **criada pela interface do jogo**, como faria uma pessoa: apelido "Lia", faixa "18 anos ou mais", personagem "Feminino" sem mudanças e "Finalizar personagem".
- Nada foi gravado direto no armazenamento.
- As telas mostram o estado real de quem acabou de começar: nível 1, 0/100 XP, 0 estrelas, Gênesis 0/20, a fase 1 liberada e as demais bloqueadas.
- A ficha "Éden" foi liberada na Biblioteca pelo próprio jogo, ao abrir a fase 1 (Personagens 0/35, Lugares 1/19).
- Não houve nenhum progresso, recompensa ou recurso inventado.

**Cuidados nas capturas:**
- Cada captura só foi feita na rota certa, com as imagens carregadas, sem indicador de carregamento, com a cena 3D pronta na Central e com o jogo em primeiro plano, sem diálogo do sistema.
- O script fecha o aviso "não está respondendo" se ele aparecer. Nesta execução, ele não apareceu.
- Os mapas ficam na posição em que o próprio jogo os abre, na fase atual.
- O "ponteiro" do último toque é retirado antes da captura, para nenhum botão aparecer realçado como se tivesse sido escolhido.

| Captura | Tela | Observação |
|---|---|---|
| ![](../lancamento/google-play/previa/captura-01-central.jpg) | **01 — Central do Jogador** | Acampamento 3D com a personagem, missões, desafio diário e os atalhos História, Começar e Quiz |
| ![](../lancamento/google-play/previa/captura-02-historia-mapa.jpg) | **02 — Mapa da História** | Mapa pintado de Gênesis, com a personagem na fase 1 e as fases seguintes bloqueadas |
| ![](../lancamento/google-play/previa/captura-03-fase.jpg) | **03 — Fase** | "A criação do mundo": pintura de Aivazovsky, referência Gênesis 1:1–2:3, 10 perguntas, aviso da nova ficha na Biblioteca |
| ![](../lancamento/google-play/previa/captura-04-quiz.jpg) | **04 — Quiz** | Primeira pergunta do desafio da fase 1 ("Em qual dia foram feitos o sol, a lua e as estrelas?"), sem resposta escolhida |
| ![](../lancamento/google-play/previa/captura-05-personagem.jpg) | **05 — Personagem** | Guarda-roupa com a personagem 3D ("12 de 35 itens desbloqueados", que são os itens iniciais reais) |
| ![](../lancamento/google-play/previa/captura-06-biblioteca.jpg) | **06 — Biblioteca** | Biblioteca bíblica com as abas e os contadores reais |
| ![](../lancamento/google-play/previa/captura-07-quiz-mapa.jpg) | **07 — Mapa do Quiz** | Caminho dos Escribas, "Vale dos Iniciantes", com os modos de desafio |

**Ordem sugerida na Play Console:** 01, 02, 03, 04, 05, 07 e 06, até 8 capturas. Se quiser usar só 5, sugiro 01, 02, 03, 04 e 05.

## 5. Limitações e observações

1. **Barra de status:** ela mostra o relógio do emulador (7:29 e 7:30) e um ícone genérico de notificação do sistema. O **modo de demonstração** do Android (relógio fixo e sem notificações) foi enviado antes de cada captura, mas não teve efeito na imagem do emulador Android 16 usada pelo GitHub Actions. Não há aviso, texto de depuração nem nome do emulador na tela. Se você preferir sem barra de status, dá para cortar os 63 px do topo: 1080 × 1857, proporção 1,72, ainda dentro das regras. Não fiz isso para manter as capturas exatamente como saíram do aparelho.
2. **APK de depuração:** as capturas usam o APK de **depuração** da versão 1.0.0, porque só ele permite que o Playwright conduza o jogo. O conteúdo é o mesmo do build de lançamento: mesmo commit, mesmo build do jogo e mesmo versionName/versionCode. Nada indica depuração nas imagens. O APK e o AAB de lançamento **não foram gerados nem alterados**.
3. **Instabilidades do emulador resolvidas durante o trabalho:**
   - Na primeira execução, os dois mapas saíram rolados para o topo, por um erro do meu script.
   - Na segunda, um clique esperou uma navegação inexistente no WebView.
   - Na terceira, um botão ficou com o realce do último toque.

   Todas foram corrigidas no script, e as capturas finais são as da 4ª execução (46725875097).
4. **Capturas de tablet:** não foram feitas. São opcionais na Play Console.

## 6. Arquivos

```
docs/lancamento/google-play/
├── icone/bible-quest-icone-512.png
├── destaque/bible-quest-destaque-1024x500.png
├── capturas/01-central.png … 07-quiz-mapa.png
├── capturas/capturas.json        (aparelho, versão do app, perfil criado e telas)
├── capturas/apk-badging.txt      (versão do APK usado)
└── previa/                       (miniaturas e pranchas só para revisão; não enviar à Play)
tools/google-play/                (ferramentas de geração; fora do jogo)
.github/workflows/capturas-google-play.yml
docs/relatorios/RECURSOS_GOOGLE_PLAY.md e .pdf
README.md e CHANGELOG.md           (só documentação: resumo desta entrega)
```
