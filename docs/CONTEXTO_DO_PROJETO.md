# Bible Quest — Contexto completo do projeto (para pessoas e assistentes de IA)

**Atualizado em:** 07/12/2026 · **Versão:** 1.0.0 (`package.json`) · **Repositório:** `theuzxl13-oss/Bible-Quest`

Este documento explica **o que é o projeto, como o código está organizado, as regras que precisam ser seguidas e o que falta fazer**. Ele foi escrito para que outra pessoa ou outra ferramenta de IA consiga continuar o trabalho sem ter acompanhado as conversas anteriores.

---

## 1. O que é

**Bible Quest — Uma jornada pelas Escrituras** é um jogo bíblico educativo da **Kzann Tech**, para todas as idades, em português do Brasil.

- O jogador cria um **personagem próprio em 3D** (que não representa ninguém da Bíblia) e tem uma **Central do Jogador** em forma de acampamento 3D.
- **Modo História:** um caminho de fases na ordem dos livros da Bíblia (cânon de 66 livros, em 10 mundos). Hoje há conteúdo jogável no **Pentateuco completo, em 49 fases**: **Gênesis (20)**, **Êxodo (7)**, **Levítico (7)**, **Números (8)** e **Deuteronômio (7)**. Cada fase tem introdução, trecho bíblico curto, pintura em domínio público e um desafio de perguntas.
- **Modo Quiz:** um mapa próprio ("Caminho dos Escribas"), com 4 regiões e 24 desafios, treino livre com 10 modalidades, desafio diário e multiplayer de **demonstração** (local, só no site).
- **Biblioteca:** fichas de personagens, livros e lugares, liberadas conforme o jogador avança, além de linha do tempo e revisão inteligente.
- **Progressão única** nos dois modos: XP, níveis, estrelas, conquistas, missões e itens de roupa desbloqueáveis.
- **Tudo é local:** não há servidor nem conta. O progresso fica no aparelho.

Ele existe em duas formas, a partir do **mesmo código**:
1. **Site:** https://theuzxl13-oss.github.io/Bible-Quest/ (GitHub Pages, publicado pela `main`). Hoje já está na 1.0.0.
2. **Aplicativo Android** (`com.kzanntech.biblequest`), feito com Capacitor. Ainda **não foi publicado** na Google Play (ver a seção 12).

---

## 2. Tecnologias

| Item | Uso |
|---|---|
| **React 19 + TypeScript + Vite** | Aplicação inteira (SPA) |
| **react-router-dom 7** | Rotas com `HashRouter` (endereços com `#/`) |
| **Three.js 0.187** | Personagem 3D (modelos GLB) e a cena do acampamento |
| **Capacitor 8.6** | Empacota o site como app Android (WebView em `https://localhost`) |
| **Vitest + Testing Library** | Testes (33 arquivos, 393 testes) |
| **GitHub Actions** | Testes, publicação do site, APK de teste, AAB assinado |
| Fontes | Cinzel (títulos), Crimson Pro (texto bíblico), Inter (interface), via `@fontsource` |

Não há backend. Existe um esquema **Supabase** preparado (`docs/supabase/schema.sql`, `src/services/supabase/`), mas ele está **desligado**.

---

## 3. Comandos

```bash
npm ci                  # instalar
npm run dev             # rodar no computador (http://localhost:5173)
npm run typecheck       # verificação de tipos (tsc -b)
npm test                # todos os testes (vitest run)
npm run build           # build do SITE (pasta dist/)
npm run build:android   # build do APP (vite --mode android)
npm run build:previa    # build da PRÉVIA (/previa/)
npm run android:sync    # build:android + cap sync android
```

**Antes de qualquer envio, estes três precisam passar:** `npm run typecheck`, `npm test` e `npm run build`.

### Os três modos de build
`vite.config.ts` define três constantes globais (declaradas em `src/globais.d.ts`):

| Constante | Site | App Android | Prévia |
|---|---|---|---|
| `__VERSAO__` | versão do `package.json` | igual | igual |
| `__ANDROID__` | `false` | `true` | `false` |
| `__PREVIA__` | `false` | `false` | `true` |

O código exclusivo do Android fica atrás de `if (ANDROID)` (`src/plataforma.ts`) e **some do pacote do site**. A prévia usa outro prefixo de armazenamento, para não misturar dados com o site oficial, que fica no mesmo domínio.

---

## 4. Organização das pastas

```
src/
├── main.tsx, App.tsx      entrada e rotas (HashRouter)
├── versao.ts, plataforma.ts, globais.d.ts
├── types/index.ts         todos os tipos do domínio (Question, Experience, Profile, Progress, Settings…)
├── state/GameContext.tsx  estado global do jogo (perfil, progresso, configurações, ações)
├── services/
│   ├── game/              REGRAS do jogo: engine, scoring, levels, progression, daily, streak,
│   │                      review, freeModes, quizMap, journeyMap, items, library, acampamento, marcos
│   ├── storage/           repositórios sobre o localStorage (as telas nunca acessam o localStorage)
│   ├── multiplayer/       contrato + demonstração local + versão Supabase (desligada)
│   ├── supabase/          configuração (desligada)
│   ├── auth.ts, content.ts
├── data/                  CONTEÚDO
│   ├── bible/canon.ts     os 66 livros
│   ├── story/             fases do Modo História (Pentateuco completo: 49 fases)
│   ├── questions/         banco de perguntas (criação, Noé, Abraão, José, Moisés, geral…)
│   ├── quiz/regions.ts    regiões e desafios do mapa do Quiz
│   ├── library/           fichas: personagens, livros e lugares
│   ├── character/         bases do personagem, itens de roupa e visual
│   ├── mapas/             cenários e artes dos mapas
│   ├── images.ts          pinturas do Wikimedia Commons, com créditos
│   ├── achievements.ts, timeline.ts, worlds.ts, themes.ts, acampamento.ts
├── pages/                 telas (story/, quiz/, free/, library/, onboarding/ e telas avulsas)
├── components/            camp/ (Central 3D), character/ (personagem e editor), map/ (mapas),
│                          quiz/ (perguntas), layout/ (moldura e navegação), base/ (componentes comuns)
├── character3d/           motor do personagem 3D (runtime.ts, rig, roupas, cabelo, cena do acampamento)
├── android/nativo.ts      integração nativa (botão voltar, barras, links externos, tela de abertura)
├── admin/                 painel administrativo local (NÃO entra no app Android)
├── styles/                tokens.css, ponte.css, acessibilidade.css, alto-contraste.css, componentes/, telas/
└── test/                  testes (Vitest)

public/
├── images/                pinturas (domínio público)
├── mapas/genesis/         mapas pintados (com LICENCAS.md)
├── models/personagem/     heroi-masculino.glb, heroi-feminino.glb e versões "leve" (com LICENCAS.md)
├── privacidade/index.html POLÍTICA DE PRIVACIDADE (publicada em /privacidade/)
└── manifest.webmanifest, favicon.svg

android/                   projeto Android do Capacitor (Gradle, manifesto, ícones)
capacitor.config.ts        appId com.kzanntech.biblequest, appName "Bible Quest"
tools/                     ferramentas FORA do jogo: android/ (ícones, verificações), google-play/
                           (imagens da loja), personagem/ (Blender), mapa/ (geração dos mapas)
docs/                      documentação (ver docs/README.md); lancamento/ é o mais importante agora
lab/                       bancada local de testes visuais (ignorada pelo git)
```

---

## 5. Telas e rotas

Todas usam `#/` (HashRouter). Rotas com `p(...)` exigem perfil criado.

| Rota | Tela |
|---|---|
| `#/` e `#/boas-vindas` | Boas-vindas |
| `#/entrar` | Cadastro local: apelido e faixa de idade (`ate12`, `13a17` ou `18mais`) |
| `#/personagem`, `#/personagem/personalizar` | Escolha da base (masculino/feminino) e personalização |
| `#/painel` | **Central do Jogador** (acampamento 3D, missões, atalhos) |
| `#/historia` | Mapa do Modo História |
| `#/historia/:livro/:fase` | Página da fase; `/historia` = cena; `/desafio` = perguntas |
| `#/quiz`, `#/quiz/desafio/:id` | Mapa do Quiz e desafios |
| `#/quiz/treino`, `#/quiz/treino/:modo` | Treino livre (10 modalidades) |
| `#/quiz/multiplayer` | Demonstração (no Android, redireciona para o treino) |
| `#/biblioteca` e as fichas | Biblioteca |
| `#/linha-do-tempo`, `#/revisao`, `#/diario` | Linha do tempo, revisão e desafio diário |
| `#/conquistas`, `#/perfil`, `#/estatisticas`, `#/ranking` | Progresso do jogador |
| `#/guarda-roupa` | Personalizar (nome e expressão; visual fixo nesta versão) |
| `#/configuracoes`, `#/sobre` | Configurações (texto, contraste, animações) e Sobre (créditos e link da privacidade) |
| `#/admin/*` | Painel administrativo (só no site; no app não existe) |

---

## 6. Dados do jogador

- Tudo fica no **localStorage** do navegador ou do WebView, com o prefixo `bible-quest:v1:` (na prévia, `bible-quest-previa:v1:`). As chaves são `profile`, `progress`, `settings` e `custom-content`.
- O acesso passa **sempre** pelos repositórios de `src/services/storage/repositories.ts`. Para ligar um servidor no futuro, basta implementar as mesmas interfaces.
- O jogador pode **exportar** os dados (JSON) e **apagar perfil e progresso** em Perfil.
- O app pede só a permissão `INTERNET`, para o login Google opcional e a sincronização. Sem anúncios nem análise de uso; coleta só de quem entra com Google (nome, e-mail e progresso). Isso está declarado na política de privacidade e na Play Console. **Qualquer mudança nisso exige atualizar a política e as declarações.**

---

## 7. Conteúdo e regras editoriais (obrigatórias)

- **Texto bíblico:** só **trechos curtos** da **Almeida Revista e Corrigida de 1911** (domínio público), sempre com referência. Os trechos de Gênesis e Êxodo foram conferidos contra a edição impressa de 1911 (`docs/relatorios/VALIDACAO_FINAL_ARC1911.md`). Todo trecho novo passa pela mesma conferência. O teste `src/test/arc1911.test.ts` protege os trechos.
- **Narrativa dramatizada:** precisa estar identificada como tal e **não pode atribuir falas** a Deus, a Jesus ou a personagens bíblicos.
- **Imagens:** obras em domínio público do Wikimedia Commons, com crédito em `src/data/images.ts`. Imagens e modelos gerados por IA e recursos CC0 são permitidos, com origem, ferramenta, data e licença registradas (para o personagem, em `public/models/personagem/LICENCAS.md`).
- **Novo livro no Modo História:** criar `src/data/story/<livro>.ts` (veja `genesis.ts` e `helpers.ts`), mais as perguntas em `src/data/questions/`. O livro é liberado depois do anterior. Só publicar com revisão textual e teológica.

---

## 8. Aplicativo Android

- **Identificador permanente:** `com.kzanntech.biblequest`. **Nunca pode mudar.**
- **Versão:** `versionName 1.0.0` e `versionCode 1` (em `android/app/build.gradle`). Cada envio novo à Google Play precisa de um `versionCode` maior.
- **Android:** mínimo API 24 (7.0), alvo e compilação API 36 (Android 16). Sem código nativo próprio.
- **Funciona sem internet:** o jogo vem dos arquivos locais (`dist/`).
- **Desligado no app:** painel administrativo, multiplayer de demonstração e leitura em voz alta.
- **Recursos nativos:** ícone adaptativo, tela de abertura, barras do sistema no tom do jogo, botão voltar e links externos no navegador do sistema (`src/android/nativo.ts`).
- **Assinatura:** o AAB de lançamento é gerado **só no GitHub Actions** (`android-lancamento.yml`), quando se cria uma etiqueta `android-v<versão>-<versionCode>` (para a 1.0.0: `android-v1.0.0-1`). A chave de upload fica em 4 segredos do ambiente protegido `assinatura-android`: `BQ_UPLOAD_KEYSTORE_BASE64`, `BQ_UPLOAD_KEYSTORE_PASSWORD`, `BQ_UPLOAD_KEY_ALIAS` e `BQ_UPLOAD_KEY_PASSWORD`. **Nunca** coloque a chave ou as senhas no repositório. O fluxo nunca envia nada à Google Play.

---

## 9. Fluxos do GitHub Actions

| Arquivo | Quando roda | O que faz |
|---|---|---|
| `deploy.yml` | push na `main` (e testes em `claude/**` e PRs) | Tipos, testes, build e **publicação do site** (só pela `main`) |
| `pages-previa.yml` / `previa.yml` | push na `claude/bible-quest-android` | Publica a **prévia** em `/previa/`, junto com o site oficial e `/privacidade/` |
| `android.yml` | push na `claude/bible-quest-android` | Testes, APK de depuração e teste num emulador |
| `android-verificacoes.yml`, `android-diagnostico.yml` | push na `claude/bible-quest-android` (quando os arquivos deles mudam) ou manual | Verificações extras no emulador, com evidências em `docs/relatorios/evidencias/` |
| `android-lancamento.yml` | etiqueta `android-v*` | **AAB assinado** (artefato guardado por 1 dia) |
| `capturas-google-play.yml` | manual | Capturas reais do app no emulador, para a loja |

Commits só de documentação usam `[skip ci]` no título, para não disparar publicações.

---

## 10. Branches e forma de trabalhar

- **`main`**: versão oficial. **Tudo o que entra nela é publicado no site.** Só recebe mudanças por PR aprovado pelo dono.
- **`claude/bible-quest-android`**: **branch de trabalho**. Os fluxos de prévia e do app dependem dela, então **não apague**.
- As branches `claude/arrumacao`, `claude/dazzling-johnson-mig8ai`, `claude/google-play-recursos`, `claude/loving-carson-8mrbjo`, `claude/nifty-bell-79gwoj` (de outro projeto) e `claude/privacidade-oficial` já estão integradas ou são descartáveis. O dono autorizou apagar e ainda precisa fazer isso pela página **Branches** do GitHub.
- A etiqueta `v0.16.1` é um ponto de retorno antigo. **Etiquetas `android-v*` só podem ser criadas com a confirmação do dono.**

### Regras para quem for mexer no código (resumo do `CLAUDE.md`)
1. A cada mudança, no mesmo commit:
   - entrada no topo do `CHANGELOG.md`;
   - linha no topo de "Histórico de atualizações" do `README.md` (manter só 4);
   - ajuste das seções afetadas do README;
   - `ROADMAP.md` se mudar planos.
2. Documentos técnicos vão em `docs/planos/` ou `docs/auditorias/` e são listados em `docs/README.md`. Relatórios em PDF vão em `docs/relatorios/`, sempre com uma versão `.md` de mesmo nome.
3. Interface e documentação em **português do Brasil**.
4. Não mudar funcionalidades sem necessidade comprovada. Não fazer merge na `main` sem aprovação. Não publicar na Google Play.
5. Nunca colocar chaves, senhas ou dados pessoais no repositório. O e-mail público de suporte é `rmejssjemr@gmail.com`.

---

## 11. Testes

`npm test` roda 393 testes em `src/test/`. Destaques:
- regras do jogo: pontuação, níveis, progressão, diário, revisão;
- conteúdo: consistência das fases, perguntas e fichas;
- `arc1911.test.ts`: trechos bíblicos conferidos;
- `android.test.tsx`: o app não tem dependências de anúncios ou análise, os recursos desligados e o link da privacidade;
- `assinatura.test.ts`: as regras do fluxo de assinatura;
- `privacidade.test.ts`: a política publicada e o e-mail de suporte;
- `pages-previa.test.ts` e `previa.test.ts`: a prévia não mistura dados com o site.

---

## 12. O QUE PRECISA SER FEITO

### A. Lançamento na Google Play (prioridade agora)

O roteiro completo está em **`docs/lancamento/COMO_LANCAR.md`**.

| # | Tarefa | Quem | Situação |
|---|---|---|---|
| 1 | Conta de desenvolvedor | Dono | ✅ Pessoal, criada há menos de 1 mês, identidade verificada |
| 2 | Versão 1.0.0 na `main` e no site | — | ✅ Feito (PR #4, 04/12/2026) |
| 3 | Política de privacidade no ar | — | ✅ https://bible-quest-8ja.pages.dev/privacidade/ |
| 4 | Ícone, imagem de destaque e 7 capturas | — | ✅ `docs/lancamento/google-play/` |
| 5 | Textos da loja e respostas dos formulários | — | ✅ `docs/lancamento/PAGINA_DA_LOJA.md` e `PLAY_CONSOLE_DECLARACOES.md` |
| 6 | Apagar as branches antigas no GitHub | Dono | ⏳ Pendente (a ferramenta de IA não tem permissão para apagar) |
| 7 | **Criar a chave de upload** no computador do dono e cadastrar os 4 segredos | Dono, com guia | ⏳ **Próximo passo.** Guia: `docs/lancamento/ASSINATURA_ANDROID_PASSO_A_PASSO.md` |
| 8 | Criar a etiqueta `android-v1.0.0-1` e baixar o AAB assinado no mesmo dia | IA (com confirmação) ou dono | ⏳ Depende do passo 7 |
| 9 | Criar o app na Play Console e preencher a ficha, a privacidade, a segurança dos dados, a classificação e o público-alvo | Dono | ⏳ |
| 10 | **Teste fechado obrigatório:** 12 testadores por 14 dias seguidos (conta pessoal nova) | Dono e testadores | ⏳ O dono precisa reunir 12 pessoas com Android e conta Google |
| 11 | Pedir acesso à produção e enviar para análise | Dono | ⏳ Depois do teste |

**Decisão pendente do dono:** o público-alvo. O jogo tem a faixa "até 12 anos", então entram as Políticas para Famílias, que o app já cumpre (sem anúncios, sem coleta de dados, sem permissões).

**Limitações conhecidas das imagens da loja:** nas capturas, a barra de status mostra o relógio real do emulador. Elas foram feitas com o APK de depuração, mas com o mesmo conteúdo da 1.0.0.

### B. Durante o teste fechado
- Recolher as opiniões dos testadores. Se houver erros, corrigir e enviar a **1.0.1** (versionCode 2, etiqueta `android-v1.0.1-2`), atualizando a versão no `package.json` e no `android/app/build.gradle`.

### C. Depois do lançamento (planos, ver `ROADMAP.md`)
1. **Conteúdo:** continuar o Modo História na ordem dos livros (Levítico, Números, Deuteronômio…), sempre com revisão textual (ARC 1911) e teológica.
2. **Visual (Etapa 2, Fase 1, passo 1.7):**
   - Conquistas e Biblioteca já foram feitos;
   - faltam **Perfil, Quiz e História**, uma entrega por vez, com autorização;
   - depois vem o passo 1.8.
3. **Personagem 3D:** produção das peças do editor modular (cabelos, barbas e roupas), integração e validação (`docs/planos/EDITOR-3D-PLANO.md`).
4. **Anúncios recompensados (AdMob):** avaliados e **adiados para a 1.1.0** (`docs/relatorios/AUDITORIA_ANUNCIOS_RECOMPENSADOS.md`). Exigiriam mudar a política de privacidade, a segurança dos dados e as regras para crianças.
5. **Servidor (Supabase):** conta, ranking real e multiplayer de verdade. O esquema está pronto em `docs/supabase/schema.sql`, mas ainda não foi ativado.

---

## 13. Onde encontrar mais

| Assunto | Arquivo |
|---|---|
| Visão geral e funcionalidades | `README.md` |
| Histórico de todas as versões | `CHANGELOG.md` |
| Planos futuros | `ROADMAP.md` |
| Índice da documentação | `docs/README.md` |
| Lançamento (comece aqui) | `docs/lancamento/COMO_LANCAR.md` |
| Auditoria final da 1.0.0 | `docs/relatorios/AUDITORIA_FINAL_LANCAMENTO_1_0_0.md` |
| Regras do projeto | `CLAUDE.md` |
