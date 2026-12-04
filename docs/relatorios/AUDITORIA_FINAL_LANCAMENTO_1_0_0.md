# Bible Quest 1.0.0 — Auditoria final de lançamento (Android)

**Data:** 01/12/2026
**Branch:** `claude/bible-quest-android`
**Commit auditado:** `d1c7d46` (revisão bíblica ARC 1911 encerrada)
**Natureza:** auditoria. Nenhum código, configuração ou conteúdo foi alterado. Nada foi publicado, nenhuma chave foi criada e não houve merge.

**Legenda:**
- **APROVADO:** verificado e sem pendência.
- **PENDENTE:** falta uma ação, de preferência antes da publicação, ou uma verificação que depende do proprietário ou de aparelho físico.
- **BLOQUEADOR:** impede a publicação até ser resolvido.

## 1. Conclusão

**A versão 1.0.0 está tecnicamente pronta para iniciar a preparação do lançamento Android.**

- **Bloqueadores técnicos no código: nenhum.**
- **Situação das verificações:**
  - typecheck, 349 testes automatizados, build web e build Android passaram;
  - o APK de depuração e o AAB de lançamento foram gerados e conferidos no GitHub Actions;
  - o teste no emulador Android 16 (API 36) aprovou 18 de 18 verificações, incluindo o uso sem internet;
  - no navegador, as 16 rotas abrem sem nenhum pedido à internet e sem erro no console.
- **O que impede a publicação na Google Play** são etapas do proprietário e de teste, já conhecidas e documentadas (seção 3). A principal é a assinatura: sem a chave de upload, não existe AAB assinado para enviar.

## 2. Itens auditados

| # | Área | Situação | Evidência e observações |
|---|---|---|---|
| 1 | **Integridade do conteúdo e dos dados** | **APROVADO** | 197 perguntas e 37 passagens. Todas as 477 referências existem na ARC 1911. Os 9 trechos pendentes foram conferidos no impresso de 1911 (`VALIDACAO_FINAL_ARC1911.md`). Testes `content`, `lancamento` e `arc1911`: uma única resposta certa por pergunta, alternativas sem repetição, IDs únicos, 66 livros com só Gênesis e Êxodo jogáveis (os outros 64 seguem "em preparação"). O conteúdo bíblico é idêntico antes e depois do encerramento da revisão (SHA-256) |
| 2 | **Fluxos de navegação e telas** | **APROVADO** | `flow.test.tsx` (29 testes): cadastro → personagem → mapa → fase → cena → desafio → estrelas; fases bloqueadas não abrem por URL; endereços antigos redirecionam; página inexistente mostra mensagem amigável. No navegador, com o build Android, as 16 rotas (Central, História, Gênesis, fase, Quiz, treino, guarda-roupa, Biblioteca, Linha do tempo, Conquistas, Perfil, Configurações, Sobre, Revisão, Ranking, Diário) abriram sem erro de console |
| 3 | **Criação de personagem, progresso e salvamento local** | **APROVADO** | Testes `personagem` (18), `flow`, `services` e `central-persistente`: aparência salva e igual em todas as telas depois de recarregar; dados corrompidos são ignorados sem quebrar; migração das bases antigas. No navegador, o perfil continua depois de recarregar; chaves gravadas: `bible-quest:v1:profile`, `:progress` e `:settings` |
| 4 | **Funcionamento offline** | **APROVADO** | O manifesto não declara permissões, nem INTERNET (conferido no AAB e no APK pelo CI). O Capacitor usa só os arquivos locais (`webDir: dist`, sem `server.url`). Fontes, modelos 3D e pinturas vão dentro do pacote. No navegador, com toda a rede externa bloqueada, foram **0 pedidos externos** em 16 rotas. Os links externos abrem no navegador do sistema |
| 5 | **Exportação e exclusão de dados** | **APROVADO** | Perfil → "Exportar meus dados": no app, copia e mostra os dados em texto (o WebView não baixa arquivos; teste `android.test.tsx`); no navegador, foi conferido "texto exibido". "Apagar definitivamente" remove perfil e progresso: restou só `bible-quest:v1:settings` (preferências de acessibilidade e gráficos), o que bate com a política de privacidade ("apagar o perfil e todo o progresso"). A desinstalação apaga tudo |
| 6 | **Compatibilidade Android, Capacitor e API 36** | **APROVADO / PENDENTE** | Capacitor 8.6; minSdk 24, targetSdk e compileSdk 36; AGP 8.13. Emulador Android 16 (API 36): aprovado (item 6a). **PENDENTE:** teste em aparelho físico (abertura e ANR, memória da Central 3D, WebView antigo no Android 7–9), com o roteiro já pronto em `ANDROID_TESTE_APARELHOS_FISICOS.md` |
| 6a | **Verificação no emulador (CI)** | **APROVADO** | Execução [46644638151](https://github.com/theuzxl13-oss/Bible-Quest/actions/runs/46644638151) do commit `d1c7d46`: **18 de 18 verificações passaram** no Android 16 (API 36), incluindo sem internet, botão voltar, link externo, progresso salvo e nenhum FATAL EXCEPTION. Uma execução anterior falhou por instabilidade do script (seção 4) |
| 7 | **Permissões, dependências e segurança** | **APROVADO** | Nenhuma permissão do sistema (a `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` é interna do AndroidX e não aparece ao usuário). `allowMixedContent: false`. Sem SDK de anúncios, análise ou rastreamento (teste `android.test.tsx`). Painel administrativo e multiplayer de demonstração ficam fora do app (`__ANDROID__`). `npm audit` das dependências do app: **0 vulnerabilidades**. Sem chaves ou credenciais no repositório (a assinatura vem de variáveis de ambiente). Melhorias opcionais na seção 5 |
| 8 | **Acessibilidade** | **APROVADO** (com 1 melhoria) | Testes `acessibilidade`, `altoContraste` e `base`: foco preso nas janelas, Esc, áreas de toque ≥ 44 px, alto contraste e redução de animações. axe-core 4.10 (WCAG 2 A/AA) em 16 rotas: **15 sem violações**. Biblioteca: 1 violação (`aria-required-children`), porque o link "Linha do tempo" fica dentro de um `tablist`. Não impede o uso; correção opcional na seção 5 |
| 8b | **Desempenho** | **APROVADO / PENDENTE** | JS principal 758 kB (234 kB gzip) e biblioteca 3D 788 kB (207 kB gzip). Pacote do app: AAB de 18,9 MB, bem abaixo do limite de 200 MB. Primeira tela em 0,7 s no navegador; a Central 3D leva cerca de 7 s no Chromium sem GPU, o que não representa um celular. **PENDENTE:** medir no aparelho físico (o mesmo do item 6) |
| 9 | **Build Android e assinatura** | **APROVADO / PENDENTE** | No CI (`android.yml`, commit `d1c7d46`): `assembleDebug` e `bundleRelease` concluídos. AAB conferido: versionName 1.0.0, versionCode 1, targetSdk 36, sem permissões do sistema, sem bibliotecas nativas (`.so`), com o jogo dentro. Configuração de assinatura por variáveis `BQ_UPLOAD_*`, sem chave no repositório. **PENDENTE (proprietário):** criar a chave de upload e gerar o AAB assinado. O fluxo `android-lancamento.yml`, que gera o AAB assinado, só pode ser disparado quando estiver no `main` (decisão de consolidar as branches) ou num build local |
| 10 | **Requisitos atuais da Google Play** | **APROVADO** (técnicos) / **PENDENTE** (conta e loja) | Técnicos atendidos: API alvo 36 (exigida desde 31/08/2026), formato AAB, 64 bits e páginas de 16 KB não se aplicam (sem código nativo), sem ID de publicidade, Segurança dos dados = "nenhum dado coletado". Pendentes do proprietário: ver seção 3. Fontes oficiais consultadas em 29/11/2026 (`docs/lancamento/PLAY_CONSOLE_DECLARACOES.md`). Neste ambiente não foi possível reabrir as páginas da Google em 01/12 |

## 3. Pendências que impedem a publicação (proprietário)

Nenhuma delas é defeito do código. Todas precisam estar resolvidas antes do envio à Play Console.

| # | Pendência | Classificação | Onde está preparado |
|---|---|---|---|
| P1 | Chave de upload, Play App Signing e AAB assinado | **BLOQUEADOR da publicação** | Assinatura configurada no `build.gradle`; segredos `BQ_UPLOAD_KEYSTORE_BASE64`, `BQ_UPLOAD_KEYSTORE_PASSWORD`, `BQ_UPLOAD_KEY_ALIAS` e `BQ_UPLOAD_KEY_PASSWORD` |
| P2 | Política de privacidade numa URL pública (obrigatória, porque o público inclui crianças) | **BLOQUEADOR da publicação** | Texto pronto em `docs/lancamento/POLITICA_DE_PRIVACIDADE.md` |
| P3 | Conta de desenvolvedor verificada e app registrado (verificação de desenvolvedor do Android, em vigor no Brasil desde 30/09/2026) | **BLOQUEADOR da publicação** | `PLAY_CONSOLE_DECLARACOES.md` |
| P4 | E-mail de suporte público | PENDENTE | `PAGINA_DA_LOJA.md` |
| P5 | Teste fechado com 12 testadores por 14 dias (se a conta for pessoal e criada depois de 13/11/2023) | PENDENTE | `LANCAMENTO_ANDROID_1_0.md` |
| P6 | Teste em aparelho físico (abertura, ANR, memória e WebView antigo) | PENDENTE, recomendado antes do teste fechado | `ANDROID_TESTE_APARELHOS_FISICOS.md` |
| P7 | Questionário de classificação (IARC), público-alvo e Políticas para Famílias | PENDENTE | `PLAY_CONSOLE_DECLARACOES.md` |
| P8 | Materiais da loja: ícone de 512 px, imagem de destaque de 1024 × 500 e 2 a 8 capturas reais do aparelho | PENDENTE | `PAGINA_DA_LOJA.md` |
| P9 | Consolidar a branch no `main`, para disparar o `android-lancamento.yml`, ou gerar o AAB assinado localmente | PENDENTE (decisão) | — |

## 4. Verificação no emulador Android 16 (CI)

| Execução | Resultado |
|---|---|
| [46639033818](https://github.com/theuzxl13-oss/Bible-Quest/actions/runs/46639033818) (workflow_dispatch, `d1c7d46`) | Job "Testes, build e APK de depuração": **sucesso** (349 testes, APK e AAB). Job "Teste no emulador": o emulador iniciou (boot em 42 s), o APK foi instalado e 9 verificações passaram (API 36, página local `https://localhost`, boas-vindas sem perfil, Central com perfil e cena 3D carregada, multiplayer e voz desativados, Biblioteca). Já a verificação **"painel administrativo inacessível"** falhou, e a etapa seguinte (botão voltar) ficou parada por mais de 30 minutos. **Cancelei a execução** às 12:16 |
| Análise | O script lê a tela 2,5 s depois de mudar de rota, sem esperar o texto aparecer (`tools/android/verificar-no-emulador.cjs:107`). Reproduzi localmente com o build Android: `#/admin` mostra "Este caminho não está no mapa" em ~0,5 s. O painel continua fora do app (teste `android.test.tsx` "o painel administrativo não existe no aplicativo" passando). Desde a última execução aprovada no emulador (`655df55`), só mudaram textos bíblicos, a página Sobre e testes; nenhuma rota. **Conclusão: instabilidade de tempo do script no emulador lento, não regressão do app** |
| Nova execução [46644638151](https://github.com/theuzxl13-oss/Bible-Quest/actions/runs/46644638151) (mesmo commit `d1c7d46`) | **Sucesso.** Build e APK em 1 min 46 s; emulador em 6 min. **18 de 18 verificações aprovadas:** API 36; página dos arquivos do app; boas-vindas sem perfil; Central com perfil e cena 3D carregada; painel administrativo inacessível; multiplayer de demonstração inacessível e sem atalho; voz oculta; Biblioteca; voltar na Biblioteca volta à Central; voltar na Central sai do app; link externo abre no navegador do sistema; o jogo continua na mesma tela depois do navegador; nenhuma requisição à internet; sem internet abre direto na Central com o progresso salvo; a Central mostra o jogador sem internet; nenhum FATAL EXCEPTION. **Confirma que a falha anterior foi instabilidade de tempo do script** |

## 5. Melhorias não obrigatórias

Nenhuma é necessária para a 1.0.0. Todas ficam para quando o proprietário decidir.

1. **Biblioteca:** tirar o link "Linha do tempo" de dentro do `role="tablist"` (`src/pages/library/Library.tsx:63`). Resolve a única violação do axe.
2. **Verificação no emulador:**
   - trocar a leitura imediata (`isVisible`) por uma espera pelo texto (`waitFor`), na linha 107;
   - definir `timeout-minutes` no job do emulador (`android.yml`), para que um travamento não segure o executor por até 6 horas.
3. **Dependência de desenvolvimento:** `cross-spawn` 7.0.6 (crítica, só no Windows), trazida pelo `@capacitor/cli`. Não vai para o app; `npm audit fix` atualiza o lockfile.
4. **Ações do GitHub:** `setup-java@v4` e ações em Node 20 geram avisos de descontinuação. Atualizar para as versões novas.
5. **Modelo do Capacitor:**
   - o `FileProvider` com `external-path "."` e o `config.xml` com `access origin="*"` vêm do modelo e não são usados pelo jogo; dá para restringi-los;
   - `allowBackup="true"` está documentado na política de privacidade e nas declarações.
6. **Exclusão de dados:** as preferências (tamanho do texto, contraste) continuam depois de apagar o perfil, como diz a política. Se o proprietário preferir, "Apagar definitivamente" pode limpar também as preferências.

## 6. Comandos e evidências

| Verificação | Resultado |
|---|---|
| `npm run typecheck` | ✅ sem erros |
| `npm test` | ✅ 31 arquivos, 349 testes |
| `npm run build` | ✅ |
| `npm run build:android` | ✅ sem o painel administrativo (`AdminApp` ausente do pacote do app) |
| `npm audit --omit=dev` | ✅ 0 vulnerabilidades |
| Navegador (Chromium, 412 × 915, build Android, rede externa bloqueada) | ✅ 16 rotas; 0 pedidos externos; 0 erros de console; perfil depois de recarregar; exportar (texto) e apagar conferidos |
| axe-core 4.10, WCAG 2 A/AA | 15 de 16 rotas sem violações; 1 violação na Biblioteca |
| CI `android.yml`, execução 46639033818 | ✅ APK e AAB conferidos; emulador cancelado por travamento do script (seção 4) |
| CI `android.yml`, execução 46644638151 | ✅ build, APK, AAB e emulador Android 16: 18/18 |
