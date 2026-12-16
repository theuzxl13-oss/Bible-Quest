# Bible Quest

**Uma jornada pelas Escrituras.** Jogo bíblico educativo para todas as idades, desenvolvido pela **Kzann Tech**.

O jogador cria o **próprio personagem** (que não representa ninguém da Bíblia), monta seu **acampamento** e escolhe entre dois modos que compartilham a mesma evolução (XP, níveis, estrelas, conquistas e sequência diária):

- **Modo História:** um caminho de fases pela ordem dos livros, de Gênesis a Apocalipse, em 10 mundos.
- **Modo Quiz:** um mapa com 4 regiões e 24 desafios, treino livre com 10 modalidades, desafio diário e multiplayer (em demonstração).

| | |
| --- | --- |
| **Jogar agora** | https://theuzxl13-oss.github.io/Bible-Quest/ |
| **Aplicativo Android** | Versão 1.0.0 pronta para a Google Play. **Como lançar:** [`docs/lancamento/COMO_LANCAR.md`](docs/lancamento/COMO_LANCAR.md) |
| **Versão** | 1.0.0 (site e aplicativo Android). O site oficial passa a mostrar a 1.0.0 quando a versão chegar ao `main`; até lá, mostra a 0.17.7 |
| **Histórico** | [`CHANGELOG.md`](CHANGELOG.md) |
| **Próximos passos** | [`ROADMAP.md`](ROADMAP.md) |
| **Documentação técnica** | [`docs/`](docs/README.md) · **contexto completo do projeto:** [`docs/CONTEXTO_DO_PROJETO.md`](docs/CONTEXTO_DO_PROJETO.md) |

## Sumário

1. [Como jogar](#como-jogar)
2. [Funcionalidades](#funcionalidades)
3. [Tecnologias](#tecnologias)
4. [Executar no computador](#executar-no-computador)
5. [Organização das pastas](#organização-das-pastas)
6. [Como acrescentar conteúdo](#como-acrescentar-conteúdo)
7. [Testes](#testes)
8. [Publicação no GitHub Pages](#publicação-no-github-pages)
9. [Aplicativo Android](#aplicativo-android)
10. [O que depende de servidor](#o-que-depende-de-servidor)
11. [Conteúdo bíblico e licenças](#conteúdo-bíblico-e-licenças)
12. [Histórico de atualizações](#histórico-de-atualizações)

## Como jogar

1. **Boas-vindas e cadastro:** apelido e faixa etária (até 12, 13 a 17, 18 ou mais). O jogo não pede data de nascimento, endereço nem telefone.
2. **Personagem:** escolha entre o personagem masculino e o feminino e personalize o nome. Nesta versão o personagem fica exatamente como está, sem troca de roupa e com o rosto travado no original (fica para uma atualização futura); trocar entre os dois é nas Configurações, mantendo nome e progresso.
3. **Acampamento (Central do Jogador):** a tela inicial, um acampamento de aventura ao entardecer. O seu personagem é o destaque da cena, que cresce conforme você joga. No topo ficam o nível, o XP, as estrelas e a sequência; a placa de missões abre o desafio diário, os baús, a revisão e o progresso. Embaixo, "Continuar" leva à próxima fase, e as placas dos dois modos levam aos mapas.
4. **Modo História:** mapa de fases → tela da fase → cena narrativa → desafio de 5 a 10 perguntas → resultado com estrelas e recompensas.
5. **Modo Quiz:** mapa de desafios em regiões, ou treino livre por modalidade, tema, personagem ou dificuldade.

**Regras principais:**

- **Estrelas:** a fase é concluída com 60% de acertos (1 estrela); 70% dá 2 estrelas e 90% dá 3.
- **Primeira conclusão:** pontos + 50 XP de bônus. Repetir só rende XP se você superar sua melhor pontuação.
- **Limite diário de XP de prática:** 300 XP (Modo Quiz e tentativas reprovadas).
- **Desafio diário:** 5 perguntas, com +30 XP uma vez por dia.
- **Baús do mapa:** cada um abre uma única vez.
- **Pontuação:** fácil 10, médio 15, difícil 20, e +5 por acerto a partir do 3º seguido.

## Funcionalidades

**Central do acampamento** (`#/painel`)

- Cenário 3D com tendas, fogueira animada, baú, quadro de missões, mesa de estudos, cordilheiras e florestas. No celular, a cena tem uma disposição própria, em três planos, para nada disputar o espaço do personagem.
- O personagem do jogador no centro, com o mesmo modelo 3D do criador, acenando, esperando, gesticulando e comemorando.
- Cabeçalho com retrato, nível, XP, estrelas e sequência de dias. Só dados reais: não há moedas.
- Painel de missões (placa "Missões"): desafio diário com contagem regressiva, próxima fase, baús prontos, revisão, próxima melhoria do acampamento e progresso geral.
- **Acampamento evolutivo:** jarros, palmeiras, lamparinas, segunda tenda, estandarte, poço, rebanho e jardim são liberados por nível, fases, conquistas e baús. Nada é vendido.
- Quatro objetos clicáveis, com rótulos discretos, levam às funções reais: Personalizar (tenda), Biblioteca (mesa), Desafio diário (quadro) e recompensas (baú). O Desafio diário também está no painel de missões.
- Sem WebGL, um cenário ilustrado em 2D.

**Personagem**

- Modelo 3D (GLB) com esqueleto, animações (espera, caminhada, vitória, saudação, descoberta) e expressões.
- Personalizar só com o nome (rosto travado no original, sem morphs de expressão/piscar), "Restaurar aparência original" e "Salvar personagem"; o visual do personagem é fixo nesta versão (sem troca de roupa, cores ou acessórios — a maquinaria de itens/cores fica guardada para uma atualização futura, e os desbloqueios continuam registrados no progresso).
- Giro de 360°, zoom, vistas de frente, lado e costas, e qualidade gráfica ajustável (automática, alta, leve ou 2D).
- A mesma aparência aparece em todas as telas.

**Modo História**

- Mapa de aventura em 2D com camadas: o caminho sobe da fase 1 por regiões ilustradas de Gênesis (criação, Éden, Caim e Abel, Noé, Babel, Abraão, Isaque e Jacó, José no Egito), com paredões, escadas, lagos, cachoeiras e marcos de cada história. Fases em medalhão com 3 estrelas, avatar na fase atual e baús.
- Cabeçalho com a placa do mundo visível, o total de estrelas e o botão do baú. Ao tocar numa fase, abre a apresentação: objetivo, referência bíblica, dificuldade, recompensa e estrelas.
- O Pentateuco completo tem conteúdo em 49 fases: Gênesis (20), Êxodo (7), Levítico (7), Números (8) e Deuteronômio (7); os outros 61 livros aparecem como "em preparação".
- Cada fase tem cena em quadros (introdução, narrativa dramatizada, trechos bíblicos e aprendizado) e desafio.

**Modo Quiz**

- Mapa de desafios próprio, com cenário de templos, biblioteca, pergaminhos e enigmas. Seletor de dificuldade (Iniciante, Intermediário, Avançado e Especialista), uma região por vez, com 6 desafios cada. Atalhos para o treino livre embaixo.
- Treino livre em 10 modalidades:
  - perguntas aleatórias, verdadeiro ou falso, complete o versículo, quem sou eu?;
  - contra o tempo, ordem dos acontecimentos, identifique o livro;
  - por personagem, por tema e por dificuldade.
- Desafio diário e multiplayer em demonstração.

**Tela de perguntas**

- 8 tipos de exercício, entre eles ordenar, memória e "Relacione".
- Marca de acerto ou erro para cada pergunta e contador de acertos seguidos.
- No computador, o personagem acompanha a partida com frases de incentivo.
- Atalhos de 1 a 4 no teclado.

**Estudo e acompanhamento**

- **Biblioteca:**
  - 35 personagens, os 66 livros e 19 lugares;
  - acontecimentos, temas e linha do tempo, que indica quando uma data é estimada ou debatida.
- **Revisão inteligente:** assuntos para revisar, assuntos dominados, desempenho por livro e últimos erros.
- **Estatísticas, conquistas e perfil:**
  - 26 conquistas, histórico e recordes;
  - exportação e exclusão dos dados (LGPD).
- **Painel administrativo** (`#/admin`): edição local de perguntas e rascunhos de fases, com importação e exportação em JSON.

**Visual**

- Estilo de jogo de aventura em todas as telas: céu e montanhas no topo, madeira, faixas, pergaminho e botões com relevo.
- Ícones ilustrados e coloridos (`src/components/GameIcon.tsx`) no menu, no acampamento, nas conquistas e no treino.
- Telas de jogo (perguntas e resultado) sobre a paisagem da região da fase: a arca nas fases de Noé, a torre em Babel, as pirâmides no Egito, a biblioteca no Quiz. O resultado tem faixa de vitória, personagem comemorando, estrelas grandes, moeda de XP, baú e confete.
- Cena narrativa da fase no mesmo visual: pintura em moldura de madeira, personagens em cartões de pergaminho e referências bíblicas num rolo.
- Êxodo com cenário próprio: o Nilo e o cesto entre os juncos, a sarça ardente, a porta da Páscoa, o mar aberto e o monte Sinai.
- Biblioteca, Conquistas e Perfil com placa de pergaminho, paisagem ao fundo e painéis de pergaminho e madeira.
- Central do Jogador (v0.17, tela piloto da identidade "Crônicas da Jornada"): acampamento ao entardecer, sem cidades, com cordilheiras e névoa, florestas, rochas, texturas geradas em código e a fogueira; o personagem ocupa de 40 a 45% da altura da cena. As cores dos estilos novos vêm de `src/styles/tokens.css`.
- Navegação global inferior: Central, História, Quiz, Biblioteca e Perfil (oculta nos mapas, perguntas, cenas e resultados). No computador, por enquanto, aparece só na Central; as demais telas mantêm a barra superior até serem migradas.

**Acessibilidade**

- Três tamanhos de texto, alto contraste e opção de reduzir animações. Desde a 0.17.7, um só alto contraste em todo o jogo, na família terra e marfim da Central, com superfícies sólidas (`src/styles/alto-contraste.css`).
- Leitura em voz alta.
- Foco visível com contraste também sobre pergaminho e cenários, e alvos de toque com pelo menos 44 px (área invisível, sem mudar o visual; `src/styles/acessibilidade.css`, desde a 0.17.6).
- Foco preso nas janelas dos mapas, do baú e da recompensa; Esc fecha a janela da fase e a ajuda do mapa.

## Tecnologias

- **React 19, TypeScript 7 e Vite 8.**
- **Three.js:**
  - personagem 3D e cena do acampamento;
  - carregado só quando aparece, fora do pacote inicial.
- **React Router 7** com `HashRouter`, para os links funcionarem no GitHub Pages.
- **CSS** próprio, com tokens de cor e layout responsivo.
- **Vitest e Testing Library** para os testes.
- **Fontes auto-hospedadas:** Cinzel, Inter e Crimson Pro.
- **Blender 4 e Python** para gerar os modelos 3D (`tools/`).
- **GitHub Actions** para testar e publicar.
- **Capacitor 8** para o aplicativo Android (Android 7 a 16; alvo API 36).

## Executar no computador

Requisito: Node.js 22 ou superior.

```bash
npm ci
```

```bash
npm run dev
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Abre o jogo em modo de desenvolvimento |
| `npm run typecheck` | Verifica os tipos |
| `npm test` | Roda os testes |
| `npm run build` | Gera a versão de produção em `dist/` |
| `npm run preview` | Serve a versão de produção localmente |
| `npm run build:android` | Gera a versão do aplicativo Android em `dist/` (modo `android`) |
| `npm run build:site` | Gera o site público de apresentação jogável em `dist/` (modo `site`, para a Cloudflare Pages) |
| `npm run build:previa` | Gera a prévia de desenvolvimento em `dist/` (modo `previa`) |
| `npm run android:sync` | Gera a versão do aplicativo e copia para o projeto Android (`npx cap sync android`) |

## Organização das pastas

```
.
├── README.md                Este arquivo
├── CHANGELOG.md             Histórico de todas as versões
├── ROADMAP.md               Planos futuros
├── CLAUDE.md                Regras do projeto para o assistente de código
├── docs/                    Documentação técnica (índice em docs/README.md)
│   ├── planos/              Planos de cada etapa (v0.4, editor 3D, estilo de animação)
│   ├── auditorias/          Diagnósticos técnicos (v0.5 e v0.7)
│   └── supabase/            Esquema do banco para a versão online
├── public/                  Arquivos servidos como estão
│   ├── images/art/          Pinturas em domínio público (WebP)
│   └── models/personagem/   Modelos 3D (GLB) e licenças (LICENCAS.md)
├── tools/personagem/        Scripts do Blender que geram os modelos 3D
├── .github/workflows/       Publicação automática no GitHub Pages
└── src/
    ├── App.tsx, main.tsx    Rotas e ponto de entrada
    ├── types/               Tipos do jogo (livros, fases, perguntas, progresso, personagem)
    ├── data/                Conteúdo e catálogos
    │   ├── bible/           Cânon de 66 livros
    │   ├── story/           Fases do Modo História, um arquivo por livro
    │   ├── questions/       Banco de perguntas
    │   ├── library/         Personagens, lugares e fichas dos livros
    │   ├── character/       Personagens-base, itens e aparência
    │   ├── quiz/            Regiões e desafios do Modo Quiz
    │   └── acampamento.ts   Elementos do acampamento e como liberá-los
    ├── services/            Regras do jogo (sem interface)
    │   ├── game/            Pontuação, progresso, mapas, baús, diário, itens, aparência, acampamento
    │   ├── storage/         Salvamento local e migração de versões antigas
    │   ├── multiplayer/     Contratos e demonstração
    │   └── supabase/        Configuração da versão online (sem chaves no código)
    ├── state/               Estado global do jogo (GameContext)
    ├── character3d/         Motor 3D: personagem, palco, miniaturas e cena do acampamento
    ├── components/          Peças de interface
    │   ├── layout/          Estrutura das páginas, topo e navegação global (NavegacaoGlobal)
    │   ├── camp/            Cena do acampamento (3D ou 2D)
    │   ├── character/       Personagem, editor e tela de recompensa
    │   ├── map/             Mapas de aventura (aventura/: cenário, elementos, cabeçalho e janelas)
    │   └── quiz/            Tela de perguntas e os 8 tipos de exercício
    ├── pages/               Telas
    │   ├── onboarding/      Boas-vindas, escolha e personalização do personagem
    │   ├── story/           Modo História
    │   ├── quiz/            Mapa do Modo Quiz
    │   ├── free/            Treino livre e multiplayer
    │   ├── library/         Biblioteca e linha do tempo
    │   └── *.tsx            Acampamento (Dashboard), diário, resultado, perfil, configurações e outras
    ├── admin/               Painel administrativo (carregado sob demanda)
    ├── styles/              Visual: global.css (telas antigas), tokens.css (tokens em 4 camadas), ponte.css (variáveis antigas → tokens), acessibilidade.css (áreas de toque e foco), alto-contraste.css (alto contraste unificado), ambientes.css (paletas por ambiente, desde a 0.17.8: Conquistas e Biblioteca), componentes/ (Central e componentes base bq-*) e telas/
    └── test/                Testes automatizados
```

## Como acrescentar conteúdo

**Um livro ao Modo História**

1. Crie `src/data/story/<livro>.ts` seguindo `genesis.ts`.
2. Registre o livro em `src/data/story/index.ts`.
3. Crie as perguntas em `src/data/questions/`, no mínimo 5 por fase, com `experienceId`.
4. Inclua as perguntas em `questions/index.ts`.
5. Rode `npm test`. Os testes de conteúdo conferem a ordem, as referências, as perguntas e as imagens.

**Um elemento ao acampamento**

1. Acrescente o elemento e a condição para liberá-lo (nível, fases, conquistas ou baús) em `src/data/acampamento.ts`.
2. Desenhe-o em `src/character3d/acampamento.ts` e defina a posição dele em `POSICOES`.

**Um personagem ou acessório 3D**

Siga o guia em `tools/personagem/README.md` e o plano em `docs/planos/EDITOR-3D-PLANO.md`. Registre origem, ferramenta, data e licença em `public/models/personagem/LICENCAS.md`.

## Testes

São 213 testes automatizados (Vitest e Testing Library), em 19 arquivos de `src/test/`:

| Arquivo | O que verifica |
| --- | --- |
| `rules`, `engine`, `services` | Pontuação, progresso, diário, limites de XP, salvamento e painel administrativo |
| `content` | Cânon, fases, perguntas, Biblioteca, linha do tempo e imagens |
| `aventura` | Mapas, baús, revisão inteligente e modalidades |
| `personagem`, `editor` | Itens, aparência, cores, expressão, salvamento e restauração |
| `acampamento` | Elementos liberados, próxima melhoria, baús e contagem do diário |
| `icones` | Ícones ilustrados: cobertura, ids únicos e alternativa de traço |
| `central` | Central do Jogador: acessos preservados, painel de missões pelo teclado e pelo botão de fechar, rótulos da cena, o Desafio diário pelos dois caminhos, "Continuar", visibilidade da navegação, os 13 elementos do acampamento e cores só nos tokens |
| `ponte` | Base visual da Fase 1: variáveis antigas com os valores exatos de antes, ordem de importação, tokens da Central intactos, tokens de ambiente e nenhum HEX nos arquivos novos |
| `ambientes` | Passo 1.7: camada de paletas por ambiente (sem HEX, regras só dentro de ambientes autorizados e fora do alto contraste, sem Central, ponte intacta, ordem de carregamento e contraste dos pares de Conquistas e da Biblioteca) |
| `altoContraste` | Passo 1.6: um só alto contraste (sem HEX nas regras, variáveis e superfícies do modo antigo cobertas, contraste dos pares de tokens, ordem de carregamento, preferência salva com a animação reduzida e anel do foco na Central) |
| `acessibilidade` | Passos 1.4 e 1.5: ambiente de cada rota e marca no Layout, atributo sem efeito na tela (só `tokens.css` o seleciona), foco preso e Esc nas janelas dos mapas, Tab que pula o que o painel de missões aberto encobre, áreas de toque e cor do foco, e, na Central, só as correções autorizadas (painel de missões, selo, anel duplo dos rótulos, topo, placas e Continuar, e toque dos rótulos) |
| `base` | Componentes base (bq-*): botão, painel, cartão, janela (foco preso e Esc), aviso, mensagem rápida, campo, progresso, abas (setas), cabeçalho e voltar |
| `fase0` | Fase 0 da Etapa 2: nomes oficiais da navegação, Desafio diário como destino secundário, versão vinda do pacote e acesso à linha do tempo |
| `mapas` | Regiões dos mapas de aventura, cenário de cada partida, cabeçalho com dados reais, seletor de dificuldade, bloqueios, independência dos modos, cena da fase e telas do acampamento (Biblioteca, Conquistas, Perfil) |
| `flow` | Fluxos de tela completos, do cadastro ao resultado, incluindo o acampamento |
| `android` | Aplicativo Android: painel administrativo e multiplayer de demonstração inacessíveis, ranking só com recordes do aparelho, leitura em voz alta oculta, exportar e apagar dados, botão voltar, links externos no navegador, configuração do Capacitor (identificador, `dist` local, sem site remoto), API 24/36, ícones e tela de abertura, nenhum SDK de anúncios ou análise |

O ambiente de teste não tem WebGL, então as telas usam o personagem e o acampamento em 2D. O 3D é conferido no navegador (Playwright), no celular e no computador, a cada versão.

## Publicação no GitHub Pages

Processo completo, histórico do problema e como voltar a uma versão: [`docs/planos/PUBLICACAO-E-BACKUP.md`](docs/planos/PUBLICACAO-E-BACKUP.md).

- **Produção:** o ramo `main`. Só ele publica no GitHub Pages, e uma versão chega a ele quando é aprovada.
- **Desenvolvimento:** os ramos `claude/**` e os pull requests rodam o workflow `.github/workflows/deploy.yml` só para verificar tipos, testes, build e os arquivos gerados. Não publicam.
- **Concorrência:** uma publicação em andamento nunca é cancelada. As seguintes esperam na fila (grupo `pages-producao`).
- **Publicar de novo:** aba **Actions → Verificação e publicação no GitHub Pages → Run workflow**, escolhendo o `main`.
- **Conferência:** o arquivo `assets/index-*.js` do site deve ser o mesmo gerado no build do commit publicado.
- **Ponto de retorno:** tag `v0.16.1` (commit `5a1a21f`), a versão auditada.

Configuração do GitHub:

- Em **Settings → Pages**, a origem é **GitHub Actions**.
- Em **Settings → Environments → github-pages → Deployment branches and tags**, o ramo `main` precisa estar liberado. Recomendado: deixar só o `main`.

O build usa `base: './'` e `HashRouter`, então funciona em qualquer subpasta.

## Site público de apresentação (Cloudflare Pages)

O modo `site` (`npm run build:site`) gera em `dist/` a página pública de apresentação do Bible Quest no mesmo código do jogo: a raiz abre a apresentação (hero com o personagem 3D, modos História e Quiz, como funciona, galeria com artes existentes, aviso de Android em breve sem link de loja, contato `questbible01@gmail.com`, rodapé Kzann Tech e link para a Política de Privacidade) e o botão **Jogar agora** entra no fluxo atual do jogo no navegador. Projeto Cloudflare Pages `bible-quest` (`https://bible-quest-8ja.pages.dev/`), aguardando o primeiro deployment e a conferência do proprietário — sem aprovação final registrada. Configuração para a Cloudflare Pages: comando de build `npm run build:site`, diretório de saída `dist`. Os builds padrão, de prévia e Android mantêm a entrada atual do jogo (sem a apresentação) e não incluem o chunk do site.

## Aplicativo Android

Versão 1.0.0, pronta para a Google Play e ainda não publicada. **Roteiro do lançamento:** [`docs/lancamento/COMO_LANCAR.md`](docs/lancamento/COMO_LANCAR.md). Relatório da primeira etapa: [`docs/relatorios/ANDROID_ETAPA_1.md`](docs/relatorios/ANDROID_ETAPA_1.md).

- **Tecnologia:** Capacitor 8.6.2. Identificador permanente `com.kzanntech.biblequest`, nome "Bible Quest", Android mínimo API 24 (7.0), alvo API 36 (Android 16).
- **Funciona sem internet como convidado:** o jogo inteiro vem dos arquivos locais de `dist`, copiados para dentro do aplicativo. A única permissão é `INTERNET`, para a conta Google opcional (login e sincronização).
- **Sem permissões:** o aplicativo não pede nenhuma permissão, nem a de internet. Os links externos abrem no navegador do sistema.
- **Build do aplicativo:** `vite build --mode android` define `__ANDROID__` como verdadeiro. No build do site essa constante é falsa e o código exclusivo do aplicativo sai do pacote: o site continua idêntico, byte a byte.
- **Desativado no aplicativo, nesta primeira versão:**
  - painel administrativo (rota e módulo fora do pacote);
  - multiplayer de demonstração (a rota leva ao treino livre);
  - leitura em voz alta.

  A implementação de cada um continua no projeto e no site.
- **Experiência nativa:**
  - ícone adaptativo com versão monocromática;
  - tela de abertura do Android 12+;
  - barras do sistema no tom do jogo, com a página encaixada entre elas;
  - botão voltar (fecha a janela aberta, volta uma tela, sai na Central);
  - retrato nos celulares e rotação livre em tablets;
  - links externos no navegador do sistema.
- **Verificações complementares** (`.github/workflows/android-verificacoes.yml`, iniciado à mão): tela de abertura, ícone, depuração do WebView só no APK de depuração e teste sem a permissão INTERNET; evidências em `docs/relatorios/evidencias/android-etapa-1/`.
- **Build no GitHub Actions** (`.github/workflows/android.yml`): typecheck, testes, build do site (conferido contra a 0.17.9), build do aplicativo, `cap sync`, APK de depuração, verificação do APK e teste num emulador Android 16. O APK fica disponível como artefato do fluxo. Não há chave de assinatura nem segredos no repositório.
- **AAB de lançamento assinado** (`.github/workflows/android-lancamento.yml`): roda pela etiqueta `android-v<versão>-<versionCode>`, no ambiente protegido `assinatura-android`, com os 4 segredos `BQ_UPLOAD_*`; para sem os segredos e recusa AAB sem assinatura, com chave de depuração ou com outra chave; nunca envia à Google Play. Passo a passo em `docs/lancamento/ASSINATURA_ANDROID_PASSO_A_PASSO.md`.
- **Pastas:**
  - `android/`: projeto Android;
  - `capacitor.config.ts`: configuração do Capacitor;
  - `src/android/`: integração nativa;
  - `src/plataforma.ts`: constante `ANDROID`;
  - `tools/android/`: ícones, verificação no emulador e perfil de teste.

## Conta Google opcional e servidor

O jogo é **local primeiro**: como convidado, perfil e progresso ficam só no aparelho (`localStorage`) e nada é enviado. **Entrar com Google é opcional** e sincroniza uma cópia do save (perfil, personagem, progresso e preferências) com o **Supabase**, para continuar em outro aparelho. Ao entrar, o save da nuvem é mesclado com o local sem perder progresso; sair mantém o jogo local; apagar a conta apaga nuvem, conta e dados do aparelho.

| Recurso | Hoje | Futuro |
| --- | --- | --- |
| Perfil e progresso | Local; com Google, sincronizado na nuvem | — |
| Rankings | Seus recordes reais; nenhum jogador inventado | Comparação com outros jogadores |
| Multiplayer | Demonstração local, identificada como tal | Salas por código em tempo real |
| Desafio diário | Data do aparelho, com proteção contra relógio atrasado | Data e recompensa validadas no servidor |
| Painel administrativo | Edição local com exportação em JSON | Publicação para todos, com permissões |

A conta liga com dois valores **públicos** de build, `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (ver `.env.example`); sem eles, o botão de Google aparece indisponível. Banco e regras em `docs/supabase/login-google.sql`; passo a passo gratuito de configuração em `docs/supabase/CONFIGURACAO_LOGIN_GOOGLE.md`. Nunca coloque a chave `service_role`, o segredo do cliente Google, senhas ou tokens no código.

## Conteúdo bíblico e licenças

- **Texto bíblico:**
  - só trechos curtos da Almeida Revista e Corrigida de 1911 (domínio público), sempre com referência;
  - os trechos de Gênesis e Êxodo foram conferidos contra a edição de 1911 (auditoria e correções de 29/11/2026; trechos pendentes conferidos nas páginas impressas em 01/12/2026, ver `docs/relatorios/VALIDACAO_FINAL_ARC1911.md`);
  - cada trecho novo (`src/data/story/` e perguntas "Complete o versículo") passa pela mesma conferência antes de uma publicação oficial.
- **Narrativa:** a narrativa dramatizada é identificada como tal e não atribui falas a Deus, a Jesus ou a personagens bíblicos.
- **Imagens:** 29 obras em domínio público do Wikimedia Commons, com créditos em `src/data/images.ts` e na tela Sobre.
- **Modelos 3D:** origem, ferramenta, data e licença de cada arquivo em `public/models/personagem/LICENCAS.md`.

## Histórico de atualizações

O histórico completo, com todas as versões desde a 0.1, está em [`CHANGELOG.md`](CHANGELOG.md). As mais recentes:

- **Contexto do projeto** (07/12/2026): `docs/CONTEXTO_DO_PROJETO.md` explica o código inteiro, as regras e o que falta fazer, para pessoas e assistentes de IA. Jogo inalterado.
- **Arrumação para o lançamento** (04/12/2026): roteiro simples `docs/lancamento/COMO_LANCAR.md`, índice da documentação com o lançamento no topo e cabeçalho do README atualizado para a 1.0.0. Jogo inalterado.
- **Recursos da Google Play** (01/12/2026): ícone 512, imagem de destaque e 7 capturas reais do APK 1.0.0 (emulador 1080 × 1920) em `docs/lancamento/google-play/`. Jogo inalterado.
- **Privacidade no jogo** (01/12/2026): link "Política de Privacidade completa" na tela Sobre; e-mail de suporte `rmejssjemr@gmail.com` na política e na página da loja; o `deploy.yml` passa a exigir a página em `/privacidade/`, que ficará permanente quando chegar ao `main` (aguardando decisão).
