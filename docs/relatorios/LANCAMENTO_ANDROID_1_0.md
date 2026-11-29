# Bible Quest — Preparação para o lançamento Android (versão 1.0)

**Data:** 29/11/2026 · **Ramo:** `claude/bible-quest-android` · **Base:** `0323249`

**Classificação usada:**

| Situação | Significado |
|---|---|
| **APROVADO** | Verificado e em ordem |
| **CORRIGIDO** | Defeito encontrado e corrigido nesta etapa |
| **PENDENTE** | Precisa de ação do proprietário ou de aparelho físico |
| **BLOQUEADOR** | Impede a publicação até ser resolvido |

## 1. Estado geral de prontidão

O **código** do Bible Quest está em estado de **versão candidata 1.0.0**:
- funciona inteiro sem internet;
- não pede nenhuma permissão;
- não tem anúncios, compras, conversa, análise de comportamento nem envio de dados;
- tem 310 testes automáticos;
- compila como site, APK de depuração e AAB de lançamento.

O que ainda impede a publicação **não é código**. São ações do proprietário:
1. criar a **chave de upload** e cadastrar os segredos;
2. **hospedar a política de privacidade** numa URL pública;
3. **conta da Play Console** verificada, com o app registrado (verificação de desenvolvedor, em vigor no Brasil desde 30/09/2026);
4. se a conta for pessoal e recente, o **teste fechado** com 12 testadores por 14 dias seguidos;
5. **teste em aparelho físico** (partida, memória e ANR), que esta etapa não pôde fazer;
6. **revisão dos trechos bíblicos** marcados "em revisão contra a fonte";
7. **materiais gráficos** da loja;
8. decisão sobre de qual ramo sai a versão (o `main` está atrás; não fiz merge).

## 2. Bloqueadores encontrados

| # | Bloqueador | Situação |
|---|---|---|
| B1 | **"Exportar meus dados" não fazia nada no aplicativo.** O WebView do Android ignora downloads de blob; o direito de acesso aos dados (LGPD), prometido no jogo e na política, não funcionava | **CORRIGIDO** |
| B2 | **"Apagar perfil e progresso" deixava dados pessoais.** A cópia do perfil feita na conversão das bases antigas (apelido e faixa etária) ficava no aparelho. A política e a Segurança dos dados não poderiam afirmar exclusão completa | **CORRIGIDO** |
| B3 | **Tela branca sem saída em caso de erro.** Não havia proteção contra exceções de renderização (por exemplo, 3D sem memória) | **CORRIGIDO** |
| B4 | **Textos que não correspondiam ao aplicativo.** A identificação citava "Supabase" e "versão publicada no GitHub Pages" e prometia conta online, ranking global e multiplayer "em breve". Sobre e Diário falavam de "versão online" e de como o multiplayer funcionaria. Isso é risco na revisão da Play (descrição enganosa) e na declaração de Famílias | **CORRIGIDO** (só no aplicativo; o site não mudou) |
| B5 | **Versão e assinatura de lançamento inexistentes.** `versionName` era 0.17.9 fixo, não havia configuração de assinatura e o AAB nunca tinha sido compilado | **CORRIGIDO** (configuração); **PENDENTE** (chave do proprietário) |
| B6 | Política de privacidade publicada numa URL pública | **PENDENTE**, proprietário (o texto está pronto) |
| B7 | Chave de upload e Play App Signing | **PENDENTE**, proprietário |
| B8 | Teste em aparelho físico (ANR na abertura visto antes só no emulador, memória da Central 3D, WebView antigo) | **PENDENTE**, roteiro pronto |

## 3. Correções realizadas

| Correção | Arquivos | Teste |
|---|---|---|
| Exportação no Android: copia os dados para a área de transferência e os mostra em texto (mesmo rótulo do botão); no site continua o download | `src/pages/Profile.tsx` | `android.test.tsx`: "Exportar meus dados funciona sem download…" |
| Exclusão completa: apagar o perfil apaga a cópia de segurança dele | `src/services/storage/repositories.ts` | `services.test.ts`: "exclusão de dados (preparação da 1.0)" |
| Limite de erro no topo do jogo, com "Voltar ao acampamento" e "Recarregar o jogo"; o progresso já fica salvo a cada mudança | `src/components/LimiteDeErro.tsx`, `src/main.tsx` | `limiteErro.test.tsx` |
| Textos do aplicativo fiéis ao que existe (identificação, Sobre, Diário) | `Login.tsx`, `About.tsx`, `Daily.tsx` | `android.test.tsx`: "a identificação não promete conta online…" |
| Versão **1.0.0**; `versionName` lido do `package.json`; `versionCode` 1 | `package.json`, `android/app/build.gradle` | Verificado no CI (APK e AAB) |
| Assinatura com a chave de **upload** só por variáveis ou segredos (`BQ_UPLOAD_*`); `*.jks` e `*.keystore` ignorados pelo Git | `android/app/build.gradle`, `.gitignore` | — |
| AAB de lançamento compilado e verificado a cada envio (bundletool: applicationId, versão, targetSdk 36, sem permissões do sistema, sem `.so`) | `.github/workflows/android.yml` | CI (seção 6) |
| Fluxo manual do AAB **assinado** (artefato de 7 dias; nunca envia à Play) | `.github/workflows/android-lancamento.yml` | Disparável depois que existir no ramo padrão |
| Auditoria de conteúdo automatizada: 66 livros; só Gênesis e Êxodo com fases; **64 em preparação**; livro concluído só com todas as fases; perguntas com referência; ids únicos | `src/test/lancamento.test.ts` | 3 testes |

## 4. Auditoria por área (fase 1)

| # | Área | Situação | Observação |
|---|---|---|---|
| 1 | Estrutura do aplicativo | APROVADO | React 19 + Vite 8; Capacitor 8; jogo inteiro em `assets/public` |
| 2 | Capacitor | APROVADO | `appId` `com.kzanntech.biblequest`; sem `server.url`; `allowMixedContent: false` |
| 3 | Compatibilidade Android | APROVADO / PENDENTE | min 24, target e compile 36; WebView antigo em Android 7–9 depende de teste físico (com a Play Store o WebView se atualiza) |
| 4 | Build | CORRIGIDO | Versão e assinatura de lançamento; AGP 8.13 |
| 5 | Manifesto e permissões | APROVADO | Nenhuma permissão do sistema; `allowBackup` ativo (progresso restaurável pelo backup do Android) |
| 6 | Inicialização e encerramento | APROVADO / PENDENTE | Tela de abertura escondida no primeiro quadro; o botão voltar sai na Central; ANR de abertura só medível no aparelho |
| 7 | Navegação e rotas | APROVADO | `HashRouter`; rotas antigas redirecionam; botão voltar fecha janelas antes de sair da tela |
| 8 | Persistência | APROVADO | `localStorage` do WebView com falha tolerada (memória de reserva); prefixo `bible-quest:v1:` |
| 9 | Migração de saves | APROVADO | 8 bases antigas convertidas (testes `migracao-bases`) |
| 10 | Central 3D | APROVADO / PENDENTE | Arquitetura persistente preservada (testes `central-persistente`); memória real só no aparelho |
| 11 | Mapas e pinturas | APROVADO | Carregamento sob demanda aprovado; não reaberto |
| 12 | Personagens e guarda-roupa | APROVADO | Rodada final em `a687336`; normal e leve |
| 13 | Modo História | APROVADO | Fluxo completo coberto por `flow.test.tsx` |
| 14 | Quiz | APROVADO | Testes `mapas` e `mapa-protecao` |
| 15 | Biblioteca | APROVADO | Sala de Estudos; 64 livros em preparação |
| 16 | Conquistas e perfil | CORRIGIDO | Exportação e exclusão |
| 17 | Configurações | APROVADO | — |
| 18 | Tratamento de erros | CORRIGIDO | Limite de erro |
| 19 | Offline | APROVADO | Sem permissão INTERNET; pinturas, fontes e modelos locais; nenhum endereço de API no pacote |
| 20 | Segurança e privacidade | APROVADO | `npm audit`: 0 vulnerabilidades; sem SDK de terceiros com rede |

## 5. Resultado dos testes

| Verificação | Resultado |
|---|---|
| `npm run typecheck` | Sem erros |
| `npm test` | **29 arquivos, 310 testes passando** (antes: 303; +7 desta etapa). Nenhum teste existente foi alterado |
| `npm audit` (com e sem dependências de desenvolvimento) | 0 vulnerabilidades |
| Varredura do pacote Android | Nenhum endereço de API. Só textos de bibliotecas (w3.org, react.dev), `localhost` e links de crédito, que abrem no navegador do sistema |

## 6. Resultado dos builds

| Build | Resultado |
|---|---|
| Site (`npm run build`) | Concluído |
| Aplicativo (`vite build --mode android`) | Concluído; sem painel administrativo nem instrumentação de diagnóstico |
| APK de depuração (CI `android.yml`, execução 46296803642, commit `c317796`) | **Aprovado.** `versionName` 1.0.0, `versionCode` 1, min 24, target e compile 36, nenhuma permissão do sistema (só a interna `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` do AndroidX), nenhuma biblioteca nativa, sem painel administrativo nem diagnóstico; 20 MB |
| AAB de lançamento, sem assinatura (mesma execução) | **Aprovado.** Compila com `bundleRelease`; o manifesto lido pelo bundletool confere applicationId, versão 1.0.0, targetSdk 36 e ausência de permissões do sistema; sem `.so` |
| Emulador Android 16 (API 36), mesma execução | **Aprovado.** Todas as verificações passaram: o jogo vem dos arquivos do app, boas-vindas sem perfil, Central com perfil e cena 3D carregada, painel administrativo e multiplayer inacessíveis, voltar (Biblioteca → Central → sai do app), link externo no navegador do sistema, nenhuma requisição para a internet, progresso salvo sem internet, nenhum `FATAL EXCEPTION`. **Aviso:** 1 ANR no emulador (3D desenhado por software, já visto antes): **PENDENTE** de confirmação no aparelho físico |

| Verificações complementares (Android 16, imagem de sistema "user" com Play Store; execução 46297765551, commit `655df55`) | **Aprovado, 0 falhas.** Build de lançamento de teste não depurável, sem permissão INTERNET, versão 1.0.0. O botão voltar, que falhava nessa imagem na avaliação anterior (2 falhas registradas), agora passa. Evidências em `docs/relatorios/evidencias/android-etapa-1/` |

Incidente corrigido nesta etapa: o fluxo `android-verificacoes.yml` procurava o bloco `release` antigo do Gradle. Com a assinatura de upload, a busca falhou, e a gravação das evidências apagou a pasta inteira mesmo com falha (commit automático `0758c35`). As evidências foram restauradas (`655df55` e `728fa22`). O fluxo agora troca a linha nova e só grava evidências quando tudo passa. O marcador de falha antigo foi removido (`5ef6d46`).

Primeira execução (`906f884`): uma verificação do script do emulador falhou porque procurava a classe `h1.welcome-title`, que saiu na reformulação visual. A rota estava certa; o script passou a usar o título acessível (`c317796`).

Compilação Android local: este contêiner não tem o SDK do Android; a compilação roda no GitHub Actions.

## 7. Configuração Android

| Item | Valor | Situação |
|---|---|---|
| Nome | "Bible Quest" (`app_name`) | APROVADO; na loja pode ser "Bible Quest: Jornada Bíblica" |
| Application ID | `com.kzanntech.biblequest` | APROVADO (permanente) |
| versionName / versionCode | 1.0.0 / 1 | CORRIGIDO. Regra: +1 no `versionCode` a cada envio à Play |
| minSdk / targetSdk / compileSdk | 24 / 36 / 36 | APROVADO (exigência: target 36 desde 31/08/2026) |
| Ícone e tela de abertura | Ícone adaptativo e monocromático; abertura no fundo terra | APROVADO |
| Orientação | Sem trava (o Android 16 ignora trava em telas grandes) | APROVADO; tablet a conferir no teste físico |
| Ambientes | Site, prévia (prefixo próprio) e aplicativo (`--mode android`) separados | APROVADO |

## 8. Assinatura

**Situação: PENDENTE (proprietário).** Nenhuma chave foi criada ou inventada; nada está no repositório.

Passos para o proprietário:
1. **Criar a chave de upload** no próprio computador e guardá-la em dois lugares seguros. Perder a chave de upload exige pedir a troca à Google.

   ```
   keytool -genkeypair -v -keystore bible-quest-upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
   ```

2. **Cadastrar no GitHub** (Settings → Secrets and variables → Actions):
   - `BQ_UPLOAD_KEYSTORE_BASE64` (gerado com `base64 -w0 bible-quest-upload.jks`);
   - `BQ_UPLOAD_KEYSTORE_PASSWORD`;
   - `BQ_UPLOAD_KEY_ALIAS` (`upload`);
   - `BQ_UPLOAD_KEY_PASSWORD`.
3. **Gerar o AAB assinado** por um destes caminhos:
   - `android-lancamento.yml`, depois que o fluxo existir no ramo padrão;
   - no computador, com as mesmas variáveis definidas: `npm run android:sync`, depois `cd android && ./gradlew bundleRelease`.
4. **No primeiro envio, aceitar a Play App Signing.** A Google guarda a chave de assinatura do app; a chave de upload só autentica os envios.

## 9. Requisitos da Google Play (consultados em 29/11/2026)

| Requisito | Situação | Fonte oficial |
|---|---|---|
| Target API 36 (Android 16) para apps novos, desde 31/08/2026 | APROVADO | https://support.google.com/googleplay/android-developer/answer/11926878 |
| Formato AAB | APROVADO (compila; verificado no CI) | https://developer.android.com/guide/app-bundle |
| Play App Signing | PENDENTE (chave de upload) | https://support.google.com/googleplay/android-developer/answer/9842756 |
| 64 bits e páginas de 16 KB | APROVADO: sem código nativo próprio; AGP 8.13 | https://developer.android.com/guide/practices/page-sizes |
| Política de privacidade em URL pública | PENDENTE (texto em `docs/lancamento/POLITICA_DE_PRIVACIDADE.md`); exigida para apps com crianças no público-alvo | https://support.google.com/googleplay/android-developer/answer/9893335 |
| Segurança dos dados | Respostas prontas (nada coletado) em `docs/lancamento/PLAY_CONSOLE_DECLARACOES.md` | https://support.google.com/googleplay/android-developer/answer/10787469 |
| Público-alvo e Políticas para Famílias (o cadastro tem "até 12 anos") | Requisitos atendidos no app (sem anúncios, sem identificadores, sem chat); declaração PENDENTE | https://support.google.com/googleplay/android-developer/answer/9893335 |
| Classificação indicativa (IARC) | PENDENTE (questionário; orientação no documento de declarações) | https://support.google.com/googleplay/android-developer/answer/9859655 |
| Anúncios | "Não contém anúncios" | — |
| Contas pessoais criadas depois de 13/11/2023: teste fechado com 12 testadores por 14 dias seguidos | PENDENTE (depende da conta) | https://support.google.com/googleplay/android-developer/answer/14151465 |
| Verificação de desenvolvedor do Android (Brasil desde 30/09/2026) | PENDENTE (conferir na Play Console) | https://developer.android.com/developer-verification |
| Prazos de políticas | Conferir antes do envio | https://support.google.com/googleplay/android-developer/answer/12851716 |

## 10. Materiais da loja

Em `docs/lancamento/PAGINA_DA_LOJA.md`, já prontos:
- nome (28 caracteres);
- descrição curta (74 caracteres);
- descrição completa (cerca de 2.300 caracteres), só com o que existe na 1.0;
- categoria (Jogos → Educativo);
- especificações dos materiais gráficos.

Pendentes (proprietário):
- **e-mail de suporte**;
- **URL da política**;
- **imagem de destaque** 1024 × 500;
- **ícone da loja** 512 × 512, a partir do ícone do app;
- **capturas reais** do aparelho físico (2 a 8).

## 11. Roteiro de testes físicos

`tools/android/teste-fisico-1.0.sh <apk> <pasta>` coleta, num aparelho real via `adb`:
- modelo, versão do Android e do WebView;
- partida a frio, 3 vezes;
- memória (PSS) na Central na 1ª e na 6ª visita;
- quadros desenhados;
- pausa e retomada;
- encerramento forçado com conferência do progresso;
- modo avião;
- logcat filtrado (ANR, `FATAL`, processo morto, falta de memória, WebGL).

Complementa os roteiros já aprovados (`ANDROID_TESTE_APARELHOS_FISICOS.md` e `PLANEJAMENTO_1_0_TESTES_FISICOS.md`).

**Recomendação:** um aparelho de entrada (2–3 GB de RAM) e um intermediário, nas qualidades automática e leve. Os números de emulador e Chromium **não** substituem essas medições.

## 12. Commits desta etapa

| Commit | Conteúdo |
|---|---|
| `5088e1a` | Exportação no Android, exclusão completa, limite de erro, textos fiéis, testes |
| `b9e884b` | Versão 1.0.0, assinatura por segredos, `android-lancamento.yml`, teste físico, documentos da Play Console |
| `906f884` | O CI de cada envio compila e verifica o AAB de lançamento |
| `5a623f2` | Relatório (primeira versão) |
| `c317796` | Verificação no emulador: boas-vindas pelo título acessível |
| `3feecdc` | Relatório com o resultado do CI |
| `655df55`, `728fa22`, `5ef6d46` | Fluxo de verificações complementares corrigido; evidências da etapa 1 restauradas e atualizadas |
| *(esta atualização)* | Relatório final |

Sem merge, sem envio à Google Play, sem AAB de produção assinado, sem mudança no site oficial (`deploy.yml` só publica a partir do `main`; foi conferido).

## 13. Próxima sequência até a publicação

1. **Proprietário:**
   - conta da Play Console verificada (tipo e data da conta);
   - e-mail de suporte;
   - URL pública da política de privacidade;
   - chave de upload e segredos.
2. **Teste físico** com `teste-fisico-1.0.sh` (aparelho de entrada e intermediário). Corrigir só o que aparecer.
3. **Revisão dos trechos bíblicos** "em revisão contra a fonte" (ARC 1911) e das perguntas.
4. **Decidir o ramo de lançamento** e integrar (merge pelo proprietário). Com isso, `android-lancamento.yml` passa a poder ser disparado.
5. **Gerar o AAB assinado** (versionCode 1) e criar o app na Play Console: ficha da loja, Conteúdo do app (Segurança dos dados, público-alvo/Famílias, IARC, anúncios) e país (Brasil).
6. **Teste interno**, depois **teste fechado** (12 testadores por 14 dias, se a conta for pessoal recente), com coleta de feedback.
7. **Pedir acesso à produção** e publicar a 1.0.0. Cada correção posterior: +1 no versionCode.
