# Bible Quest — Auditoria técnica: anúncios recompensados (AdMob)

**Data:** 01/12/2026
**Branch:** `claude/bible-quest-android` (versão 1.0.0)
**Natureza:** auditoria e planejamento. Nenhum código, dependência, versão ou configuração foi alterado.

## 1. Conclusão e recomendação

**É tecnicamente viável** implementar anúncios recompensados com o Google AdMob no Bible Quest Android, pelo plugin `@capacitor-community/admob` (compatível com Capacitor 8 e com o minSdk 24 do projeto).

**Recomendação: não incluir anúncios na 1.0.0. Lançar a 1.0.0 como está ("sem anúncios") e trazer os anúncios recompensados na 1.1.0.**

O motivo não é técnico. A 1.0.0 foi preparada, declarada e aprovada **sem anúncios e sem internet**, e trocar isso agora reabre quase todo o lançamento:

| O que já está feito na 1.0.0 | O que os anúncios mudam |
|---|---|
| App **sem nenhuma permissão**, nem INTERNET (testado no CI e no emulador) | O AdMob exige `INTERNET` e `ACCESS_NETWORK_STATE`, e o SDK do Google acrescenta `AD_ID` |
| **Política de Privacidade publicada e aprovada**: "não há anúncios", "não pede nenhuma permissão", "nada é enviado" | Precisa de uma **nova política**: o SDK coleta identificadores, IP e dados de uso e os envia ao Google |
| **Segurança dos dados** na Play Console: "nenhum dado coletado" | Passa a declarar coleta e compartilhamento para publicidade |
| Página da loja: "**Sem anúncios** e sem compras"; declaração "Não contém anúncios" | A loja passa a mostrar "**Contém anúncios**" |
| Público com **crianças** (o cadastro tem "até 12 anos"), atendendo às Políticas para Famílias sem esforço | Anúncios com crianças no público exigem regras extras (seção 5) |
| Testes de proteção que garantem tudo isso (sem SDK de anúncios, sem INTERNET, política coerente com o código) | Os testes teriam de ser revistos, com nova verificação no emulador |
| Teste fechado ainda por começar | Entrar com anúncios agora atrasaria o teste e aumentaria o risco de recusa |

Separando os dois, a 1.0.0 segue o caminho já validado. A 1.1.0 entra com os anúncios planejados, testados e declarados, num envio próprio.

## 2. O que o jogo tem hoje para servir de recompensa

| Recompensa pedida | Existe hoje? | Evidência |
|---|---|---|
| **Vidas** | **Parcial.** Só há "tentativas" por partida (`rules.lives`), e apenas no modo **Contra o tempo** (`TIME_ATTACK_MAX_ERRORS`). História, desafio diário, treino e revisão não têm limite de erros (`lives: 0`) | `src/components/quiz/QuizRunner.tsx:25-26`, `src/pages/free/FreePlay.tsx:15-24`, `src/pages/story/StoryChallenge.tsx:48` |
| **Moedas** | **Não existem.** A pontuação da partida usa um ícone de moeda, mas a progressão é por **XP**, com limite diário de 300 XP no treino. Itens e baús são liberados por conquistas | `src/services/game/scoring.ts:24,107`; `src/types/index.ts` (`xp`, `items`, `chests`) |
| **Dicas** | **Não existem** como recurso. "Quem sou eu?" revela pistas aos poucos, mas isso é a própria mecânica | `src/pages/free/FreePlay.tsx:18` (`progressiveClues`) |

Os três tipos de recompensa precisariam ser **criados**, e isso é mudança de jogo. Proposta de menor impacto, sem moeda nova e sem desequilibrar a progressão:
1. **Tentativa extra:** ao esgotar as tentativas no Contra o tempo, oferecer "Assistir a um anúncio para continuar com +1 tentativa", uma vez por partida.
2. **Dica:** botão "Eliminar uma alternativa errada", nas perguntas de múltipla escolha. Uma por partida obtida com anúncio, e sempre opcional.
3. **XP bônus do dia:** dobrar o XP de uma partida de treino uma vez por dia, respeitando o limite diário.

Não recomendo criar "moedas" agora. Isso exigiria loja, economia e equilíbrio, o que muda o escopo do jogo.

**Regras de ouro:**
- nenhuma fase, livro ou conteúdo bíblico fica bloqueado atrás de anúncio;
- tudo continua possível sem assistir anúncios;
- limite de anúncios por dia, por exemplo 5;
- o anúncio só começa quando o jogador toca no botão.

## 3. Compatibilidade técnica (Android + Capacitor)

| Item | Situação | Evidência |
|---|---|---|
| Plugin | `@capacitor-community/admob` **8.5.1** (28/11/2026), licença MIT, `peerDependencies: @capacitor/core ^8.0.0` | `npm view` e pacote baixado só para análise, fora do projeto |
| Projeto | Capacitor **8.6**, minSdk **24**, target/compile **36** | `package.json`, `android/variables.gradle` |
| minSdk do plugin | 24, o mesmo do projeto | `android/build.gradle` do plugin |
| SDKs nativos | `com.google.android.gms:play-services-ads` 25.4.x e `com.google.android.ump:user-messaging-platform` 4.0.0 | `android/build.gradle` do plugin |
| Permissões acrescentadas | `INTERNET` e `ACCESS_NETWORK_STATE` (manifesto do plugin); o SDK do Google também acrescenta `com.google.android.gms.permission.AD_ID` | `AndroidManifest.xml` do plugin |
| Formato recompensado | Suportado: `prepareRewardVideoAd` / `showRewardVideoAd`, com os eventos `Rewarded`, `Dismissed` e `FailedToLoad` | API do plugin |
| Arquitetura do jogo | O anúncio abre em tela cheia nativa, por cima do WebView. É preciso pausar a cena 3D e o cronômetro durante o anúncio | `src/android/nativo.ts`, `QuizRunner` (cronômetro) |
| Builds separados | O modo `android` do Vite já separa app e site. O site e a prévia **não** carregariam anúncios, só o app | `vite.config.ts` (`__ANDROID__`) |
| Tamanho | O SDK de anúncios aumenta o app em alguns MB (hoje o AAB tem 18,9 MB) | Estimativa; medir no build |

### Confirmação válida da recompensa

- A recompensa só é dada no evento **`Rewarded`** (o "onUserEarnedReward" do SDK), que o Google dispara quando o jogador assiste até o fim.
- Fechar o anúncio antes (`Dismissed` sem `Rewarded`) ou falha ao carregar (`FailedToLoad`) **não dão nada**.
- Cada exibição recebe um identificador único, e a recompensa é concedida **uma única vez** por identificador. Isso evita duplicar a recompensa com dois toques ou voltar e reabrir.
- **Verificação no servidor (SSV) do AdMob:** exige um servidor HTTPS público que confira a assinatura de cada recompensa. O jogo não tem servidor, nem conta. Como as recompensas são locais e não há ranking online, **recomendo a confirmação pelo SDK no aparelho**. O risco de fraude fica restrito ao próprio aparelho. A SSV só passa a fazer sentido se um dia houver progresso na nuvem.

### Sem internet ou sem anúncio disponível

- O anúncio é **pré-carregado** quando há rede. Sem rede, ou sem anúncio disponível, o botão aparece **desabilitado** com o texto "Anúncio indisponível agora".
- O jogo continua igual: a partida termina normalmente e a dica não aparece.
- Nenhuma tela espera pelo anúncio. Nenhum erro de rede bloqueia o jogo.
- O progresso continua só no aparelho, sem login.

## 4. iOS e App Store (planejamento futuro)

| Item | Situação |
|---|---|
| Plataforma iOS no projeto | **Não existe**: não há pasta `ios/` nem `@capacitor/ios`. Seria preciso adicionar a plataforma |
| Plugin no iOS | Suportado: iOS 15+, Google-Mobile-Ads-SDK 13.11 e GoogleUserMessagingPlatform 3.x (CocoaPods ou Swift Package Manager) |
| Requisitos | Mac com Xcode, conta **Apple Developer Program** (paga por ano), app AdMob para iOS e IDs de unidade próprios |
| Rastreamento | Sem anúncios personalizados e sem uso do IDFA, a janela de rastreamento (App Tracking Transparency) pode não ser necessária. Se houver personalização, ela é obrigatória. Também é preciso cadastrar os identificadores SKAdNetwork no `Info.plist` |
| Privacidade na App Store | Preencher a "Privacidade do app" (os dados do SDK de anúncios) e o manifesto de privacidade (`PrivacyInfo.xcprivacy`) |
| **Categoria Infantil (Kids)** | As regras da Apple para a categoria Infantil restringem muito a publicidade de terceiros. **Com anúncios, o app não deve entrar na categoria Infantil.** Isso precisa ser decidido antes |

A arquitetura proposta (uma camada `anuncios` no TypeScript, que chama o plugin só no app nativo) serve para Android e iOS sem duplicar a lógica do jogo.

## 5. Privacidade, crianças e políticas (requisitos)

> As regras abaixo precisam ser **conferidas nas páginas oficiais** no momento da implementação, porque as políticas mudam. Neste ambiente não consegui abri-las hoje.
> - Políticas para Famílias (Google Play): https://support.google.com/googleplay/android-developer/answer/9893335
> - SDKs de anúncios autocertificados para famílias: https://support.google.com/googleplay/android-developer/answer/9900633
> - AdMob e conteúdo para crianças: https://developers.google.com/admob/android/targeting
> - Segurança dos dados: https://support.google.com/googleplay/android-developer/answer/10787469

1. **Público com crianças:**
   - Com crianças no público-alvo, só podem ser usados SDKs de anúncios autocertificados para famílias (o AdMob está na lista; conferir).
   - É preciso **marcar as solicitações como destinadas a crianças** (`tagForChildDirectedTreatment`), limitar a classificação dos anúncios a **"G" (livre)**, não usar anúncios personalizados e **não transmitir o ID de publicidade** de crianças.
   - **Recomendação mais segura:** **nenhum anúncio para quem escolheu "até 12 anos"** no cadastro. As recompensas continuam possíveis sem anúncio. Para "13 a 17", usar `tagForUnderAgeOfConsent`, anúncios não personalizados e classificação "G" ou "PG". Para "18 ou mais", anúncios **não personalizados** também, por simplicidade e privacidade.
   - Avaliar se a pergunta de faixa etária do cadastro atende ao "filtro de idade neutro" exigido pela Google.
2. **Remover o `AD_ID`** do manifesto (`tools:node="remove"`) se houver crianças no público, e declarar que o app não usa o ID de publicidade.
3. **Consentimento (UMP):**
   - na União Europeia, no Reino Unido, na Suíça e em alguns estados dos EUA, a Google exige o formulário de consentimento antes dos anúncios;
   - o plugin já traz o UMP;
   - alternativa: **distribuir só no Brasil** (escolha de países na Play Console), o que reduz o escopo.
4. **LGPD:**
   - anúncios não personalizados reduzem a necessidade de consentimento;
   - a nova política precisa dizer quais dados o SDK coleta, para quê, com quem (Google) e por quanto tempo;
   - para crianças, vale o art. 14 (melhor interesse), o que reforça "sem anúncios para até 12 anos".
5. **Segurança dos dados (Play Console):**
   - declarar coleta e compartilhamento com o Google para publicidade: identificadores do aparelho, IP e localização aproximada, interações e diagnósticos;
   - "Contém anúncios: Sim".
6. **Política de Privacidade:**
   - nova versão **publicada antes** do envio da 1.1.0, como a própria política promete na seção 10;
   - o link na tela Sobre continua o mesmo.
7. **`app-ads.txt`:**
   - o AdMob recomenda publicar `app-ads.txt` na **raiz** do site do desenvolvedor informado na loja;
   - `https://theuzxl13-oss.github.io/Bible-Quest/` fica numa subpasta, e a raiz `theuzxl13-oss.github.io` exigiria um repositório próprio (`theuzxl13-oss.github.io`) ou um domínio;
   - não é obrigatório para exibir anúncios, mas sem ele parte da demanda pode não comprar.

## 6. Custos e receita

| Item | Custo |
|---|---|
| Conta AdMob | Gratuita. Exige dados fiscais e de pagamento do proprietário |
| Receita | A Google fica com uma parte e paga ao atingir o valor mínimo de pagamento. **Não há como prever a receita**: ela depende do país, do público e da quantidade de anúncios. No Brasil, e sem anúncios personalizados, a remuneração por mil exibições tende a ser baixa, e uma parte do público (até 12 anos) ficaria sem anúncios pela recomendação |
| Android | Nenhum custo novo (a conta da Play Console já existe) |
| iOS | Conta Apple Developer (anual), um Mac com Xcode e o tempo de adaptação |
| Desenvolvimento (estimativa) | Android: 3 a 5 entregas pequenas (seção 7). iOS: acrescentar a plataforma e repetir os testes, mais 2 a 3 entregas |
| Domínio (opcional) | Só se escolher domínio próprio para o `app-ads.txt` |

## 7. Etapas de implementação (para a 1.1.0)

| # | Etapa | Responsável | Conteúdo |
|---|---|---|---|
| 0 | **Decisões** | Proprietário | Versão 1.1.0 ou 1.0.0; quais recompensas (seção 2); política para "até 12 anos"; países de distribuição; site para o `app-ads.txt` |
| 1 | Conta e cadastro | Proprietário | Criar a conta AdMob, cadastrar o app Android e as unidades de anúncio "Recompensado" (uma por recompensa); configurar o formulário de consentimento (UMP) |
| 2 | Camada de anúncios | Claude | Módulo `src/anuncios/` com interface única (`disponivel()`, `exibirRecompensado(motivo)`); implementação nativa pelo plugin; no site e na prévia, uma implementação vazia que sempre responde "indisponível"; IDs de teste do Google nos builds de depuração |
| 3 | Recompensas no jogo | Claude | Tentativa extra, dica e XP bônus, conforme a decisão; limite diário; identificador único por exibição; pausa da cena 3D e do cronômetro; textos claros ("Assistir a um anúncio de ~30 s para …") |
| 4 | Privacidade e configuração | Claude + Proprietário | Permissões e `AD_ID` no manifesto; marcações de criança e classificação; nova Política de Privacidade; Segurança dos dados; página da loja ("Contém anúncios"); `app-ads.txt` |
| 5 | Testes | Claude | Testes de unidade (recompensa só com `Rewarded`, nunca duas vezes, nada sem rede, nenhum anúncio para "até 12"); verificação no emulador com anúncios de teste (exibir, fechar antes, completar, modo avião); atualização dos testes de proteção da 1.0.0 |
| 6 | Envio | Proprietário | Novo versionCode, AAB assinado pelo fluxo já pronto, teste interno ou fechado e revisão da Google |
| 7 | iOS (futuro) | Ambos | Plataforma iOS, conta Apple, privacidade na App Store, decisão sobre a categoria Infantil |

## 8. Riscos

| Risco | Gravidade | Mitigação |
|---|---|---|
| Atrasar ou fazer a Google recusar a 1.0.0 ao mudar as declarações já feitas | Alta | Anúncios só na 1.1.0 |
| Violação das Políticas para Famílias (anúncio inadequado, ID de publicidade de criança) | Alta | Sem anúncios para "até 12"; marcações de criança; classificação "G"; remover `AD_ID`; não personalizados |
| Recompensa concedida sem o anúncio terminar, ou concedida duas vezes | Média | Só no evento `Rewarded`; identificador único; testes automáticos |
| O jogo ficar dependente de internet | Média | Botão desabilitado sem anúncio; nenhuma recompensa essencial; testes em modo avião |
| Experiência ruim e anúncios inadequados num app bíblico | Média | Só recompensados e voluntários; bloquear categorias sensíveis no painel do AdMob; limite diário |
| Receita baixa, sem compensar o esforço | Média | Começar com uma única recompensa (tentativa extra) e medir antes de ampliar |
| Mudanças nas políticas da Google ou da Apple | Média | Conferir as páginas oficiais no início da implementação |
| Desempenho (memória) com o SDK de anúncios e a cena 3D | Baixa/Média | Pausar o 3D durante o anúncio; medir no aparelho físico |

## 9. O que não muda

- Não haverá compras com dinheiro real.
- Não haverá anúncios intersticiais nem banners.
- O progresso continua só no aparelho, sem login.
- Nenhum conteúdo bíblico, fase ou livro fica atrás de anúncio.

Nesta auditoria, nada foi alterado: código, dependências, versões e configurações continuam iguais. O pacote do plugin foi baixado só para leitura, numa pasta temporária fora do projeto.
