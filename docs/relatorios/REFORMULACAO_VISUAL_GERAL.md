# Bible Quest — Reformulação visual geral

**Data:** 29/11/2026 · **Ramo:** `claude/bible-quest-android` · **Base:** `7ceae0e` (antes) → commits desta etapa (seção 8)

Escopo desta etapa:
- Unificar o jogo numa única linguagem visual de **RPG de aventura bíblica**.
- Dar ao Modo Quiz uma identidade própria, o **Caminho dos Escribas**.
- Remover as apresentações antigas.
- Equilibrar os dois personagens.

Sem tocar em:
- progressão, conteúdo bíblico e perguntas;
- pinturas, marcos, baús e emendas aprovados;
- a Central 3D persistente.

Sem merge, sem APK, sem publicação e sem mudanças no site oficial.

Todas as imagens deste relatório são **capturas reais** do jogo:
- Chromium com Playwright, tela de celular de 412 × 915.
- **Antes:** build do commit `7ceae0e`.
- **Depois:** build desta etapa.
- Mesmo perfil de teste nas duas versões: Tobias, 7 fases de Gênesis concluídas, gráficos em qualidade alta, movimento reduzido.

---

## 1. O que foi reformulado

**Antes, o jogo tinha duas linguagens visuais:**
- Moldura de aventura (paisagem ilustrada, placa de pergaminho, painéis de madeira) só em 6 telas: Central, mapas da História e do Quiz, Biblioteca, Conquistas e Perfil.
- Visual de "site" nas outras 20 telas:
  - barra superior com logotipo;
  - fundo escuro com silhueta de montanha;
  - faixas escuras de topo sobre pinturas;
  - rodapé com lista de links.

**Agora todas as telas do jogo usam a mesma moldura de aventura:**
- paisagem ilustrada ao fundo, coerente com o lugar da tela;
- placa de pergaminho no topo, com botão redondo de voltar ao destino certo;
- conteúdo em painéis de pergaminho e placas de madeira;
- pinturas em **moldura de madeira** com placa de pergaminho (componente novo `QuadroArte`);
- rodapé virou uma **placa de créditos em madeira**: os mesmos links e os mesmos créditos, sem cara de site.

**Entrada no jogo:**
- **Boas-vindas:** tela de abertura com o **brasão do título** em madeira e pergaminho, sobre o vale claro do acampamento. Antes era uma pintura escura com texto solto.
- **Identificação** e **escolha do personagem:** mesma paisagem clara, painéis de pergaminho e os dois cartões de personagem inteiros, lado a lado.
- Na versão anterior, o cartão feminino ficava cortado no celular.

**Caminho dos Escribas (Modo Quiz):**
- Identidade em **azul profundo**, com ouro e terracota como cores complementares.
- Sete elementos ilustrados novos, em SVG feito em código:
  - torre-biblioteca de cúpula azul;
  - caverna de pedra com jarros de pergaminhos;
  - escola antiga com pórtico de colunas;
  - estandarte azul com selo de pergaminho;
  - jarros;
  - pilha de pergaminhos;
  - mesa de escriba.
- Caminho de **lajes de pedra azulada**.
- **Céu azul profundo** que clareia em dourado no horizonte, com estrelas.
- Estandartes das fases, fita da região, placa de dificuldade e atalhos em azul e ouro.
- O mesmo universo visual da História (madeira, pergaminho, fontes e marcos), com outra cor de identidade.
- **Origem dos elementos novos:** desenhados em SVG direto no código (`Elementos.tsx`) nesta sessão, em 29/11/2026. Não há imagem externa, ferramenta de geração de imagem nem recurso de terceiros; fazem parte do código do projeto.
- Vale para o mapa, o treino livre, as modalidades, a entrada dos desafios, o diário, a revisão, o multiplayer e as partidas fora do mapa.

![Mapa do Quiz](evidencias/reformulacao-visual/12-quiz-mapa.jpg)

## 2. Telas e componentes alterados

| Tela | Rota | Mudança |
|---|---|---|
| Boas-vindas | `/`, `/boas-vindas` | Tela de abertura com brasão; personagem salvo aparece parado (sem aceno) |
| Identificação | `/entrar` | Moldura de aventura (vale do acampamento) |
| Escolha do personagem | `/personagem` | Moldura; dois cartões inteiros lado a lado |
| Personalizar / Guarda-roupa | `/personagem/personalizar`, `/guarda-roupa` | Moldura (vale na criação, tenda das vestes na edição) |
| Todos os livros | `/historia/livros` | Pintura em moldura + placa; contadores em placas de madeira |
| Página do livro | `/historia/:livro` | Pintura em moldura; trilha de fases com marcadores redondos (dourado, verde e cinza) e cartões de pergaminho |
| Entrada da fase | `/historia/:livro/:fase` | Pintura em moldura; paisagem da região da fase |
| Treino livre e modalidades | `/quiz/treino`, `/quiz/treino/:modo` | Caminho dos Escribas |
| Entrada do desafio do Quiz | `/quiz/desafio/:id` | Paisagem da região do desafio |
| Mapa do Quiz | `/quiz` | Caminho dos Escribas (seção 1) |
| Desafio diário | `/diario` | Pintura em moldura; Caminho dos Escribas |
| Revisão | `/revisao` | Caminho dos Escribas |
| Multiplayer (só no site) | `/quiz/multiplayer` | Caminho dos Escribas |
| Linha do tempo | `/linha-do-tempo` | Moldura; linha pontilhada e cartões de pergaminho |
| Fichas da Biblioteca | `/biblioteca/personagem/:id`, `/biblioteca/lugar/:id`, `/biblioteca/livro/:id` | Moldura da Sala de Estudos; voltar leva à aba certa |
| Estatísticas, Ranking | `/estatisticas`, `/ranking` | Moldura (tenda do personagem); voltar leva ao Perfil |
| Configurações, Sobre | `/configuracoes`, `/sobre` | Moldura; seções em painéis de pergaminho |
| Página não encontrada | qualquer rota inválida | Moldura ("Caminho perdido") |

**Componentes:**

| Componente | Mudança |
|---|---|
| `PaginaAventura` | Novas opções `voltar` (destino e rótulo) e `estreita`; marca a identidade da paisagem (classe `av-escribas`) |
| `CabecalhoPagina` | Destino de voltar configurável. O padrão continua sendo o acampamento, com o mesmo rótulo de antes |
| `QuadroArte` (novo) | Pintura em moldura de madeira, com placa de pergaminho e crédito de domínio público |
| `CenarioFundo` | Céu próprio por paisagem (azul profundo nos Escribas, com estrelas e montanhas azuis); sem céu próprio, o desenho é o mesmo |
| `Elementos` | 7 elementos novos do Caminho dos Escribas (seção 1) |
| `Cena` | Novo estilo de caminho `CAMINHO_ESCRIBAS` (lajes azuladas) e raios dos novos elementos |
| `cenarios.ts` | Novas paisagens das telas; regiões do Quiz redesenhadas, com os mesmos nomes e a mesma ordem; `CENARIO_ESCRIBAS` e céu `CEU_ESCRIBAS` |

**Estilos:**
- `global.css`: blocos novos ao final, um para a moldura geral e outro para o Caminho dos Escribas.
- `tokens.css`: os três tokens de cor dos estandartes do Quiz passaram de verde para azul.
- `alto-contraste.css`: regras para os novos cartões claros e as novas placas de madeira.

Pares antes e depois (todas as telas alteradas):

![Boas-vindas](evidencias/reformulacao-visual/01-boas-vindas.jpg)
![Identificação](evidencias/reformulacao-visual/02-entrar.jpg)
![Escolha do personagem](evidencias/reformulacao-visual/03-escolha-personagem.jpg)
![Personalizar](evidencias/reformulacao-visual/04-personalizar.jpg)
![Todos os livros](evidencias/reformulacao-visual/07-livros.jpg)
![Livro de Gênesis](evidencias/reformulacao-visual/08-livro-genesis.jpg)
![Entrada da fase](evidencias/reformulacao-visual/09-fase.jpg)
![Treino livre](evidencias/reformulacao-visual/13-quiz-treino.jpg)
![Entrada do desafio do Quiz](evidencias/reformulacao-visual/24-quiz-desafio.jpg)
![Desafio diário](evidencias/reformulacao-visual/14-diario.jpg)
![Revisão](evidencias/reformulacao-visual/17-revisao.jpg)
![Linha do tempo](evidencias/reformulacao-visual/16-linha-do-tempo.jpg)
![Ficha da Biblioteca (bloqueada)](evidencias/reformulacao-visual/25-biblioteca-personagem.jpg)
![Estatísticas](evidencias/reformulacao-visual/20-estatisticas.jpg)
![Ranking](evidencias/reformulacao-visual/21-ranking.jpg)
![Configurações](evidencias/reformulacao-visual/22-configuracoes.jpg)
![Guarda-roupa](evidencias/reformulacao-visual/23-guarda-roupa.jpg)
![Sobre](evidencias/reformulacao-visual/26-sobre.jpg)

> A captura "antes" da entrada do desafio do Quiz mostra a página não encontrada. O endereço usado no inventário anterior estava errado (`q-iniciante-1`), e a versão antiga não foi capturada de novo. A versão antiga dessa tela usava o mesmo visual de "site" das outras: painel escuro sobre fundo escuro, com link de voltar em texto.

## 3. Elementos antigos removidos

Cada remoção foi feita depois de verificar todas as referências no código, nos estilos e nos testes.

| Removido | Onde estava | Referências verificadas | O que ficou no lugar |
|---|---|---|---|
| **Abertura do mundo "Gênesis"** (janela com pintura, personagens e o botão "Entrar no mundo") | `StoryMap.tsx` e estilos `.world-intro`, `.intro-chars` | Só o próprio mapa a usava. Um teste de fluxo clicava no botão | O mundo continua sendo **registrado como visto** (`worldsSeen`) na primeira visita, sem tela. O dado salvo mantém o mesmo significado |
| **Aceno do personagem nas boas-vindas** (`pose="wave"`) | `Welcome.tsx` | — | Personagem parado (`idle`), só o escolhido |
| **Estilos da antiga tela de chegada** (personagem caminhando: `.arrival*`, animação `walk-in`) | `global.css` | Nenhuma tela usava mais (a rota `/chegada` já redirecionava para a Central) | Nada. A rota `/chegada` **continua** redirecionando, para não quebrar links antigos |
| **Estilos das boas-vindas antigas** (`.welcome`, `.welcome-bg`, `.welcome-rays` etc.) | `global.css` | Só a tela antiga | Tela de abertura nova (`.av-abertura`, `.av-brasao`). Ficou `.welcome-char`, que continua em uso |
| **Faixas escuras de topo** (`hero hero-mid`) nas telas de livros, livro, fase e diário | 4 telas | — | `QuadroArte`. As **mesmas pinturas e os mesmos créditos** |
| **Links "voltar" em texto** (`back-link`) nas telas migradas | várias telas | O estilo `.back-link` continua existindo (há um teste de acessibilidade que o exige) | Botão redondo de voltar na placa do topo |

**O que não foi removido, de propósito:**
- O gesto de aceno do personagem **na Central**: é uma animação ambiente do acampamento, que o pedido manda preservar.
- O aceno de comemoração no acerto das perguntas.
- Recursos compartilhados, conteúdo bíblico e dados de progresso.
- Nenhum modelo 3D e nenhuma pintura.

## 4. Como funciona agora a escolha entre os dois personagens

**Na escolha:**
- Exatamente **dois** personagens selecionáveis: **Masculino** e **Feminino**.
- Os dois usam o mesmo tipo de modelo 3D, com a mesma qualidade de malha, roupa e iluminação.
- Os cartões ficam lado a lado e inteiros no celular.
- O personagem marcado se mexe levemente (pose parada viva); o outro fica parado.
- O botão "Personalizar" leva ao guarda-roupa com a base escolhida.

**Paridade:**
- A base feminina começava com o cabelo em trança presa atrás. De frente, isso parecia cabelo curto e deixava a personagem pouco reconhecível.
- Agora ela começa com **cabelo longo**, que já existia nos modelos feminino normal e leve (`Cabelo_longo`).
- Isso vale **só para personagens novos**.
- Da esquerda para a direita: trança, longo, ondulado e coque.

![Cabelos da base feminina](evidencias/reformulacao-visual/feminina-cabelos.jpg)

**Em todo o jogo aparece só o personagem escolhido:**
- Central, mapa da História, partidas, Perfil e boas-vindas usam `PlayerCharacter`, que lê o personagem salvo.
- A tela de escolha não mostra mais personagens de exemplo além dos dois.

**Ainda pendente (seção 9):** a paridade de **rosto e silhueta**. Os dois rostos ainda são muito parecidos, e isso exige trabalho de modelagem em Blender nos arquivos `.glb`, fora do que era seguro nesta etapa.

## 5. Como a compatibilidade dos dados salvos foi preservada

- **Nenhuma chave de armazenamento, nenhum identificador e nenhuma estrutura de dados mudou.** Perfil, progresso, configurações e prévia continuam com os mesmos prefixos.
- **Personagens salvos:**
  - continuam como estão: corpo, cabelo, barba, rosto, cores e itens equipados;
  - a troca do cabelo padrão feminino só afeta `newAppearance()`, que é usada ao **criar** um personagem.
- **Bases antigas:** as oito bases anteriores (`BASES_ANTIGAS`) continuam sendo convertidas pelo corpo, guardando o id antigo em `baseOriginal`. Nada foi alterado nessa migração; os testes `migracao-bases` passam.
- **`worldsSeen`:** com a abertura do mundo removida, o mapa continua gravando o mundo como visto na primeira visita. Um teste novo garante isso.
- **Rotas antigas:** `/chegada`, `/mapa`, `/jornada/*`, `/capitulo/*`, `/desafio/*`, `/livre/*` e `/multiplayer` continuam redirecionando como antes.
- **Nomes e ordem das regiões do Quiz:**
  - não mudaram ("Vale dos Iniciantes", "Planície do Saber" etc.);
  - os nomes internos das paisagens ("Biblioteca antiga" etc.) também ficaram iguais;
  - mudaram só os desenhos e as cores.

## 6. Recursos aprovados que ficaram intactos

| Recurso | Como foi conferido |
|---|---|
| **Central 3D persistente** (cena única por sessão, pausa, retomada, liberação) | Nenhum arquivo de `character3d/`, `cicloCentral`, `VigiaCentral` ou `stage` foi alterado. Captura **idêntica pixel a pixel** à anterior. Testes `central-persistente` e `central` passam |
| **Mapa da História** (pinturas, marcos, baús, emendas, carregamento sob demanda) | Nenhum arquivo de `map/trilha`, `artes.ts`, `mapa-trilha.css` ou das pinturas foi alterado. Captura **idêntica pixel a pixel** (depois que o personagem 3D terminou de carregar). Testes `mapa-trilha`, `mapa-pinturas` e `mapa-protecao` passam |
| **Biblioteca (Sala de Estudos)** | A paisagem aprovada foi congelada no próprio código, sem acompanhar o Quiz. Captura **idêntica pixel a pixel**. Os 64 livros em preparação continuam assim, sem nada marcado como concluído |
| **Conquistas e Perfil** | Capturas **idênticas pixel a pixel** |
| **Cena narrativa da fase e partidas da História** | Mesma paisagem da região. Diferenças na captura só pela pergunta sorteada |
| **Motor comum História/Quiz, progressão, perguntas, respostas, referências, pontuação, desbloqueios** | Nenhum arquivo de `services/game`, `data/questions`, `data/story` ou `data/quiz` foi alterado |
| **Pinturas de domínio público e créditos** | As mesmas imagens e os mesmos créditos, agora em moldura de madeira |
| **Modelos 3D dos personagens** | Nenhum `.glb` alterado ou apagado |

![Central (igual)](evidencias/reformulacao-visual/preservado-05-central.jpg)
![Mapa da História (igual)](evidencias/reformulacao-visual/preservado-06-historia-mapa.jpg)
![Biblioteca (igual)](evidencias/reformulacao-visual/preservado-15-biblioteca.jpg)

## 7. Resultados de typecheck, build e testes

| Verificação | Resultado |
|---|---|
| `npm run typecheck` (`tsc -b`) | sem erros |
| `npm test` (`vitest run`) | **27 arquivos, 303 testes, todos passando** (antes: 302; +1 teste novo do registro do mundo visto) |
| `npm run build` | concluído; só o aviso de tamanho de pacote, que já existia |

Os testes foram rodados a cada bloco; uma regressão encontrada foi corrigida antes de seguir.

**Testes de proteção respeitados e não alterados:**
- `ambientes` (sem cores fixas em `ambientes.css` e só ambientes autorizados).
- `acessibilidade`. Ele apontou um seletor `[data-ambiente]` fora dos arquivos autorizados. A correção foi no código: classe própria `.av-escribas` na moldura, sem mexer no teste.
- `altoContraste` (sem cores fixas nas regras de alto contraste).
- `mapa-protecao` (o título "Modo Quiz" continua sendo o título principal; "Caminho dos Escribas" é o subtítulo).
- `mapa-trilha`.

**Dois testes de comportamento foram ajustados porque o pedido mudou o comportamento esperado:**
- *flow, cadastro → … → avatar avança*: clicava em "Entrar no mundo". Agora confere que essa tela não aparece mais.
- *flow, guarda-roupa*: conferia que a aparência original feminina tinha trança. Agora confere o cabelo longo.

## 8. Commits criados

Todos no ramo `claude/bible-quest-android`, com `[skip ci]` (nenhum APK gerado):

| Commit | Bloco |
|---|---|
| `7a3cf75` | Moldura de aventura em todas as telas antigas e nova entrada |
| `f7cac53` | Caminho dos Escribas: identidade própria do Modo Quiz |
| `d0586a7` | Remoção das apresentações antigas (abertura do mundo, estilos da chegada e das boas-vindas antigas) |
| `9d74d26` | Base feminina com cabelo longo |
| *(este relatório)* | Relatório e evidências (só documentação) |

## 9. Pendências e limitações

| # | Pendência | Observação |
|---|---|---|
| P1 | **Paridade de rosto e silhueta da personagem feminina** | Rosto e corpo ainda muito parecidos com os do masculino. Exige modelagem em Blender nos `.glb` (normal e leve), registro de origem e licença e nova validação de memória no Android. Não fiz nesta etapa para não arriscar a Central persistente nem os testes de modelos |
| P2 | **Acabamento do mapa da História** | Deixado como está. O mapa já tinha a moldura de aventura, e tudo o que daria acabamento perceptível (pinturas, marcos, baús, emendas) é aprovado e protegido |
| P3 | **Cartões de pintura do treino livre** (desafio diário e multiplayer) | Ganharam moldura e sombreado azul, com títulos legíveis. As pinturas continuam escuras por natureza |
| P4 | **Testes físicos no Android** | Adiados conforme o pedido. As capturas são do Chromium em tamanho de celular, não de aparelho |
| P5 | **Bateria completa de testes de aparelho** | Adiada conforme o pedido |
| P6 | **README, CHANGELOG, ROADMAP e índice `docs/README.md`** | Não atualizados, pela regra A21 ("não atualizar documentos oficiais por enquanto"), que continua valendo (mesmo padrão dos relatórios recentes) |
| P7 | **Telas de administração** (`/admin`) | Continuam no visual de serviço, de propósito (não fazem parte do jogo) |
| P8 | **Placa do topo com nome longo** (por exemplo, "Vale dos Iniciantes") | Quebra em duas linhas no celular; legível, mas apertada |

## 10. Como ver as mudanças no navegador

**Prévia online:**
- O fluxo `previa.yml` está pronto, mas **ainda depende do dono do projeto**:
  - criar o repositório `theuzxl13-oss/bible-quest-previa`;
  - cadastrar o segredo `PREVIA_DEPLOY_KEY`.
- Até lá **não há endereço publicado**. Nenhum endereço foi inventado, e o site oficial não foi tocado.

**No computador**, com o repositório clonado:

```
git fetch origin claude/bible-quest-android
git checkout claude/bible-quest-android
npm ci
npm run dev
```

Abra o endereço que o Vite mostrar (normalmente `http://localhost:5173/`) e use o modo de celular do navegador (por exemplo, 412 × 915). Para ver o build final, rode `npm run build && npx vite preview`.

**Telas para conferir:**
- `#/boas-vindas`;
- `#/personagem` (com um perfil novo);
- `#/quiz` (Caminho dos Escribas);
- `#/quiz/treino`;
- `#/diario`;
- `#/historia/livros`;
- `#/historia/genesis`;
- `#/linha-do-tempo`;
- `#/configuracoes`;
- `#/sobre`.
