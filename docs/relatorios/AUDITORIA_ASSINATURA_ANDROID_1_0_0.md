# Bible Quest 1.0.0 — Auditoria da assinatura Android (chave de upload)

**Data:** 01/12/2026
**Branch:** `claude/bible-quest-android` (commit `d7d12fd`)
**Natureza:** diagnóstico e proposta.
- Nenhum arquivo do projeto foi alterado.
- Nenhuma chave ou senha foi criada, nem mesmo de teste.
- Nada foi enviado à Google Play.

## 1. Conclusão

| Pergunta | Resposta |
|---|---|
| Com os 4 segredos certos, o AAB sai assinado? | **Sim.** O fluxo decodifica a chave, entrega as 4 informações ao Gradle, e o `build.gradle` aplica a assinatura `upload` ao `bundleRelease` |
| Existe risco de gerar um AAB sem assinatura por engano? | **Sim, médio.** Sem os segredos, ou com só parte deles, o fluxo **termina com sucesso** e publica um artefato chamado "AAB de lançamento" **sem assinatura**. A verificação final que deveria avisar **não funciona** (seção 3, R1 e R2). A Google Play recusa AAB sem assinatura, então isso não chega aos jogadores, mas confunde e faz perder tempo |
| Alguma chave, senha ou credencial no repositório? | **Não.** O `.gitignore` bloqueia `*.jks`, `*.keystore` e `keystore.properties`; nenhum arquivo de chave aparece no histórico; o `android/gradle.properties` versionado não tem dados de assinatura. No fluxo, a chave vai para uma pasta temporária e é apagada no fim |
| Compatível com a Play App Signing? | **Sim.** O formato é AAB, assinado com a chave de **upload**; a Google guarda a chave de assinatura do app e assina o que vai aos aparelhos |
| O fluxo pode ser executado hoje? | **Não.** O botão "Run workflow" só existe para fluxos que estão no `main`, e o `android-lancamento.yml` só existe nesta branch (seção 3, R4) |

**Recomendação:** antes de cadastrar os segredos, aplicar as correções da seção 4. Elas são pequenas, mexem só no fluxo de CI e nos testes, e não tocam no jogo nem na versão.

## 2. Como a assinatura funciona hoje

1. **`android-lancamento.yml`, etapa "Chave de upload":** se `BQ_UPLOAD_KEYSTORE_BASE64` existir, decodifica o base64 para `$RUNNER_TEMP/upload.jks` e define `BQ_UPLOAD_KEYSTORE` com esse caminho.
2. **Etapa "Compilar o AAB":** passa `BQ_UPLOAD_KEYSTORE_PASSWORD`, `BQ_UPLOAD_KEY_ALIAS` e `BQ_UPLOAD_KEY_PASSWORD` como variáveis de ambiente.
3. **`android/app/build.gradle`, linhas 21–53:** `temAssinatura` só é verdadeiro com **as quatro** informações. Nesse caso, cria `signingConfigs.upload` e a aplica ao `release`. Se faltar qualquer uma, o `release` fica sem assinatura.
4. **Senha ou apelido errados:** o Gradle falha com erro. Isso é bom, porque a falha fica visível.
5. **Fim do fluxo:** a etapa "Apagar a chave temporária" (`if: always()`) remove o `.jks`, e o AAB vira artefato por 7 dias. Nada é enviado à Google Play.
6. **Valores dos segredos:** o GitHub os esconde nos registros (aparecem como `***`), e o fluxo não imprime nenhum deles.

## 3. Riscos encontrados

| # | Risco | Gravidade | Evidência |
|---|---|---|---|
| R1 | **Sucesso com segredos ausentes ou incompletos.** Sem segredos, o fluxo só avisa e gera um AAB sem assinatura como "bible-quest-aab-lancamento". Com só o arquivo cadastrado (faltando uma senha), a etapa diz "o AAB será assinado", mas o Gradle não assina e o fluxo termina com sucesso | Média | Leitura do fluxo e do `build.gradle` (`temAssinatura` exige as quatro) |
| R2 | **A conferência da assinatura não funciona.** O fluxo usa `if jarsigner -verify …; then grep "jar verified" && echo …; else echo "::warning::AAB sem assinatura"`. Com um arquivo **sem** assinatura, o `jarsigner -verify` devolve **código 0** ("jar is unsigned."). Por isso o aviso do `else` nunca aparece, e nada é impresso | Média | Reproduzido aqui: `jarsigner -verify` num arquivo sem assinatura → `exit=0`, "jar is unsigned.", nenhuma mensagem do trecho do fluxo |
| R3 | **Base64 com quebras de linha do Windows.** O `base64 -d` recusa o texto gerado com fim de linha do Windows (CRLF) ou pelo `certutil -encode`, que acrescenta linhas "-----BEGIN…". O fluxo **falha com erro**, o que é seguro, mas a mensagem ("invalid input") confunde | Baixa | Reproduzido: base64 puro → arquivo idêntico; CRLF e `certutil` → `invalid input`; com limpeza (`tr -d '\r\n '`) → arquivo idêntico |
| R4 | **O fluxo não pode ser disparado.** `workflow_dispatch` só aparece para fluxos que existem no `main`; `android-lancamento.yml` está só nesta branch | Bloqueia o uso | Já visto antes: a API respondeu 404 para este fluxo |
| R5 | **Alcance dos segredos.** Segredos do repositório ficam disponíveis para **qualquer** fluxo, em qualquer branch que receba push. Hoje só o `android-lancamento.yml` os lê, mas uma mudança futura num fluxo poderia lê-los | Baixa (o repositório só recebe push do proprietário e das sessões autorizadas) | Leitura dos 7 fluxos: só o `android-lancamento.yml` cita `secrets.BQ_UPLOAD_*` |
| R6 | **AAB assinado visível por 7 dias.** No repositório **público**, os artefatos podem ser baixados por qualquer pessoa logada no GitHub. Isso **não** expõe a chave (o AAB só leva o certificado público), mas deixa o binário de lançamento acessível | Baixa | `retention-days: 7` no fluxo |
| R7 | **Senha da chave no formato PKCS12.** O `keytool` atual cria o arquivo no formato PKCS12, que **não aceita senha da chave diferente da senha do arquivo**. Se `BQ_UPLOAD_KEY_PASSWORD` for diferente, a assinatura falha | Baixa (orientação) | Comportamento do `keytool` (JDK 9 em diante) |
| R8 | **`android/gradle.properties` é versionado.** O `build.gradle` também lê as 4 informações de propriedades do Gradle. Se alguém as colocar nesse arquivo, e não em `~/.gradle/gradle.properties`, as senhas iriam para o repositório | Baixa (prevenção) | `git ls-files` lista `android/gradle.properties`; hoje ele não tem dados de assinatura |

**Pontos aprovados:** formato AAB, `applicationId` permanente (`com.kzanntech.biblequest`), versionName 1.0.0 vindo do `package.json`, versionCode 1 (primeiro envio), sem código nativo, chave fora do repositório, arquivo temporário apagado, nenhum envio automático à Google Play.

## 4. Proposta de correção (aguarda sua aprovação)

Mudanças só em `.github/workflows/android-lancamento.yml` e num teste novo. Nada muda no jogo, no `build.gradle` ou na versão.

| # | Mudança | Resolve |
|---|---|---|
| C1 | Nova etapa **"Conferir os segredos"**, logo no início: confere os 4 segredos e **para o fluxo com erro** se faltar qualquer um, dizendo quais faltam (sem mostrar valores). O AAB sem assinatura continua sendo gerado pelo `android.yml`, que serve para conferir a compilação | R1 |
| C2 | **Conferência real da assinatura:** exige "jar verified" e **ausência** de "jar is unsigned". Mostra o dono e a impressão digital SHA-256 do certificado (`keytool -printcert -jarfile`), que são públicos. Falha se o certificado for o de depuração ("CN=Android Debug") | R2 |
| C3 | **Limpeza do base64** antes de decodificar: retirar linhas `-----BEGIN/END-----`, `\r`, quebras e espaços. Se o arquivo decodificado não for um keystore válido, a mensagem explica | R3 |
| C4 | **Disparo por etiqueta (tag)**, além do botão: `on: push: tags: ['android-v*']`. Num push de tag, o GitHub usa o fluxo do commit marcado, então **funciona sem levar nada ao `main`**. A etiqueta, por exemplo `android-v1.0.0-1` (versão + versionCode), é criada por você pelo navegador (seção 5, passo B4) ou por mim, com a sua autorização | R4 |
| C5 | **Ambiente protegido `assinatura-android`** no job, com os 4 segredos guardados **no ambiente** e não no repositório. A regra do ambiente libera só as etiquetas `android-v*` e, se você quiser, exige a sua aprovação a cada execução. Os demais fluxos deixam de enxergar os segredos | R5 |
| C6 | **Artefato com nome claro** (`bible-quest-1.0.0-versionCode-1-assinado.aab`) e retenção de **1 dia**: você baixa logo depois da execução | R6 |
| C7 | **Teste de proteção** (`src/test/assinatura.test.ts`), que confere que: o fluxo não envia nada à Google Play; exige os 4 segredos; confere a assinatura de verdade; apaga a chave temporária; e que o `android/gradle.properties` versionado não contém `BQ_UPLOAD_` | R1, R2, R8 |

O `build.gradle` pode ficar como está. Opcionalmente, ele poderia **falhar** quando só parte das 4 informações estiver definida, o que protege builds locais. Só aplico se você quiser.

## 5. O que você precisa fazer

**Regras:**
- Não envie senhas, o arquivo `.jks` nem o texto base64 nesta conversa.
- Não grave nada disso no repositório nem num serviço de nuvem aberto.
- Use um gerenciador de senhas.

### A. No seu computador (ação local, obrigatória)

Esta etapa precisa de um JDK. O Android Studio já traz um, e qualquer JDK 17 ou mais novo serve.

1. **Criar a chave de upload.** O `keytool` pede as senhas sem mostrá-las, e elas não ficam no histórico.
   - **Linux, macOS ou Git Bash:**
     ```
     keytool -genkeypair -v -keystore bible-quest-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
     ```
   - **Windows, no PowerShell:** o mesmo comando, numa linha só.
   - **Senha:** use a **mesma senha** para o arquivo e para a chave (o formato PKCS12 exige isso, ver R7). Escolha uma senha longa e guarde no gerenciador de senhas.
   - **Nome e organização:** responda com os dados que quiser mostrar no certificado (por exemplo, "Kzann Tech"). Eles são públicos dentro do AAB.
   - **Validade:** 10.000 dias, cerca de 27 anos. A Google recomenda pelo menos 25.
2. **Guardar cópias de segurança** do `bible-quest-upload.jks` em pelo menos dois lugares seguros e fora do repositório, por exemplo um pendrive guardado e um gerenciador de senhas com anexo. Se a chave de upload se perder, a Play App Signing permite pedir a troca pela Play Console, mas isso leva dias.
3. **Converter o arquivo para base64**, numa linha só e direto para a área de transferência:
   - **Windows, no PowerShell:**
     ```
     [Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\bible-quest-upload.jks")) | Set-Clipboard
     ```
     **Não** use `certutil -encode`, ver R3.
   - **macOS:**
     ```
     base64 -i bible-quest-upload.jks | pbcopy
     ```
   - **Linux:**
     ```
     base64 -w0 bible-quest-upload.jks
     ```
     Depois, copie o resultado do terminal.
4. Cole o texto **direto no GitHub** (passo B2). Não salve o base64 em arquivo. Se salvou, apague.

### B. No navegador (GitHub)

1. **Se aprovar a proposta C5:**
   - vá em **Settings → Environments → New environment**, com o nome **`assinatura-android`**;
   - em "Deployment branches and tags", escolha **Selected branches and tags** e adicione uma regra de **Tag** com o padrão **`android-v*`**;
   - opcional: em **Required reviewers**, coloque você mesmo.
2. **Cadastrar os 4 segredos:**
   - **Com C5:** nesse ambiente, em **Environment secrets → Add environment secret**.
   - **Sem C5:** em **Settings → Secrets and variables → Actions → New repository secret**.

   | Nome (exato) | Valor |
   |---|---|
   | `BQ_UPLOAD_KEYSTORE_BASE64` | o texto base64 do passo A3 (cole e salve) |
   | `BQ_UPLOAD_KEYSTORE_PASSWORD` | a senha do arquivo |
   | `BQ_UPLOAD_KEY_ALIAS` | `upload` (ou o apelido que você usou no `-alias`) |
   | `BQ_UPLOAD_KEY_PASSWORD` | a **mesma** senha do arquivo |

3. **Me avisar** quando terminar. Eu confiro **só os nomes**: os valores não são legíveis, nem por mim.
4. **Disparar o fluxo**, depois que eu aplicar C4:
   - pelo navegador: em **Code → Tags/Releases → "Draft a new release" → "Choose a tag"**, digite `android-v1.0.0-1`, escolha **Target: `claude/bible-quest-android`**, marque **"Set as a pre-release"** e publique;
   - ou autorize que eu envie a etiqueta.
5. **Baixar o AAB:** em **Actions → "Aplicativo Android (AAB de lançamento)" → a execução → Artifacts**. Confira no resumo a mensagem "AAB assinado com a chave de upload" e a impressão digital SHA-256.

### C. No navegador (Play Console)

1. Criar o app, com o nome, o idioma padrão português (Brasil), "Jogo" e "Gratuito".
2. Ir em **Testar e lançar → Teste interno → Criar versão**:
   - aceitar a **Play App Signing**, com a opção padrão "a Google gera e protege a chave de assinatura do app";
   - enviar o AAB baixado.
3. Em **Integridade do app → Assinatura do app**, conferir se o **certificado da chave de upload** tem a mesma impressão digital SHA-256 mostrada pelo fluxo.
4. **A cada novo envio, o versionCode precisa subir** (1, 2, 3…). Isso é uma mudança no `build.gradle`, que eu faço quando você pedir.

### D. O que continua exigindo ação local

| Etapa | Por quê |
|---|---|
| Criar a chave (A1) e as cópias de segurança (A2) | O arquivo `.jks` não deve existir fora do seu controle; não pode ser criado no navegador nem por mim |
| Converter para base64 (A3) | O arquivo só existe no seu computador |
| (Alternativa ao CI) gerar o AAB assinado localmente | Pelo Android Studio (**Build → Generate Signed App Bundle**) ou pelo Gradle, com as 4 informações em `~/.gradle/gradle.properties` do **seu usuário**, nunca em `android/gradle.properties` |

## 6. Próximo passo

Aguardo a sua decisão sobre as correções **C1 a C7**: todas, algumas ou nenhuma. Depois de aplicá-las, eu:
1. rodo os testes;
2. confiro localmente as novas etapas do fluxo: sem segredos, com segredos incompletos, com base64 do Windows e com um arquivo sem assinatura;
3. registro tudo no relatório.

A primeira execução real do fluxo, com a sua chave, valida a assinatura de ponta a ponta.

Os segredos e a etiqueta só serão usados depois que você os cadastrar e autorizar.
