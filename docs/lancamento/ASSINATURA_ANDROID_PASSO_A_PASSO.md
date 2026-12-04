# Bible Quest — Assinatura do AAB: passo a passo do proprietário

Fluxo usado: `.github/workflows/android-lancamento.yml` (correções C1–C7 de `docs/relatorios/AUDITORIA_ASSINATURA_ANDROID_1_0_0.md`).

> **Nunca** envie senhas, o arquivo `.jks` ou o texto base64 em conversas, e-mails ou arquivos do repositório. Guarde tudo num gerenciador de senhas.

## O que o fluxo garante

| Situação | Resultado |
|---|---|
| Falta qualquer um dos 4 segredos | Para logo no início, com erro dizendo **quais** faltam. Nada é compilado |
| Etiqueta diferente da versão do commit (ex.: `android-v1.0.0-2` com versionCode 1) | Para com erro |
| Base64 com quebras de linha do Windows ou do `certutil` | É limpo e aceito |
| Base64 inválido, senha errada ou apelido inexistente | Para com erro e uma mensagem clara |
| AAB sem assinatura | **Recusado** (erro), sem artefato |
| AAB assinado com a chave de depuração | **Recusado** (erro), sem artefato |
| AAB assinado com uma chave diferente da cadastrada | **Recusado** (erro), sem artefato |
| Tudo certo | Artefato `bible-quest-1.0.0-versionCode-1-assinado`, guardado por **1 dia**, com a impressão digital SHA-256 do certificado no resumo da execução |
| Google Play | O fluxo **nunca** envia nada. O envio é feito por você, na Play Console |

## 1. No seu computador (local)

É preciso um JDK 17 ou mais novo. O Android Studio já traz um.

**1.1. Criar a chave de upload.** Use a **mesma senha** quando o `keytool` pedir a senha do arquivo e a da chave. Os dados de nome e organização ficam públicos dentro do AAB.

```
keytool -genkeypair -v -keystore bible-quest-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

**1.2. Fazer cópias de segurança** do `bible-quest-upload.jks` em dois lugares seguros e fora do repositório.

**1.3. Copiar o arquivo em base64** para a área de transferência. Não salve o texto em arquivo.

- **Windows (PowerShell, na pasta do arquivo):**
  ```
  [Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\bible-quest-upload.jks")) | Set-Clipboard
  ```
- **macOS:**
  ```
  base64 -i bible-quest-upload.jks | pbcopy
  ```
- **Linux:** `base64 -w0 bible-quest-upload.jks` e copie o resultado.

Não use `certutil -encode`. O fluxo até limpa o formato dele, mas o comando acima é mais seguro.

## 2. No navegador: ambiente protegido (GitHub)

1. Abra **github.com/theuzxl13-oss/Bible-Quest → Settings → Environments → New environment**.
2. Name: **`assinatura-android`** → **Configure environment**.
3. **Required reviewers** (recomendado): marque e adicione **você mesmo**. A cada execução, o GitHub vai pedir a sua aprovação antes de usar a chave.
4. **Deployment branches and tags:**
   - escolha **Selected branches and tags**;
   - clique em **Add deployment branch or tag rule**;
   - em **Ref type**, escolha **Tag**;
   - em **Name pattern**, digite `android-v*`;
   - clique em **Add rule**.
   - A regra deve mostrar **"Currently applies to 0 tags"** até a primeira etiqueta existir. Isso é normal.
5. Em **Environment secrets → Add environment secret**, cadastre os 4 com os nomes **exatos**:

   | Name | Secret |
   |---|---|
   | `BQ_UPLOAD_KEYSTORE_BASE64` | cole o texto copiado no passo 1.3 |
   | `BQ_UPLOAD_KEYSTORE_PASSWORD` | a senha do arquivo |
   | `BQ_UPLOAD_KEY_ALIAS` | `upload` |
   | `BQ_UPLOAD_KEY_PASSWORD` | a mesma senha do arquivo |

6. Não cadastre esses 4 também em "Repository secrets". No ambiente, só este fluxo consegue lê-los.

## 3. No navegador: executar o fluxo

O fluxo roda quando uma etiqueta **`android-v<versão>-<versionCode>`** é criada. Para a 1.0.0 com versionCode 1, a etiqueta é **`android-v1.0.0-1`**.

**Só faça isto quando quiser gerar o AAB de lançamento.**

1. Abra **Code → Releases → Draft a new release**.
2. Em **Choose a tag**, digite `android-v1.0.0-1` e clique em **Create new tag: android-v1.0.0-1 on publish**.
3. Em **Target**, escolha a branch **`claude/bible-quest-android`**.
4. Título: `Android 1.0.0 (versionCode 1) — AAB de lançamento`. Marque **Set as a pre-release**.
5. Clique em **Publish release**. Isso cria a etiqueta e dispara o fluxo.
6. Vá em **Actions → "Aplicativo Android (AAB de lançamento)"**. Se você configurou Required reviewers, clique em **Review deployments → assinatura-android → Approve and deploy**.
7. Quando terminar, abra a execução. Em **Summary**, confira **"AAB assinado com a chave de upload"** e anote o **SHA-256**. Em **Artifacts**, baixe `bible-quest-1.0.0-versionCode-1-assinado`; ele fica disponível só por 1 dia.
8. Se quiser, apague a pre-release depois (**Releases → … → Delete**). A etiqueta continua e pode ser apagada em **Tags**.

**Alternativa:** me peça para enviar a etiqueta `android-v1.0.0-1`. Eu só faço isso com a sua confirmação.

**Se o fluxo falhar** com "Segredos de assinatura ausentes", "não abre" ou "apelido", corrija o segredo indicado no ambiente. Depois, em Actions, use **Re-run all jobs** na mesma execução.

## 4. No navegador: Play Console

1. Crie o app: português (Brasil), **Jogo**, **Gratuito**.
2. Em **Testar e lançar → Teste interno → Criar nova versão**:
   - aceite a **Play App Signing**, com a opção padrão em que a Google gera a chave de assinatura do app;
   - envie o AAB baixado.
3. Em **Integridade do app → Assinatura do app**, confira se o **certificado da chave de upload** tem o mesmo SHA-256 do resumo da execução.

## 5. Próximos envios

Cada novo AAB enviado à Play Console precisa de um **versionCode maior**: 2, 3 e assim por diante.

1. Altere `def codigoDaVersao` em `android/app/build.gradle`. Eu faço isso quando você pedir.
2. Crie a etiqueta correspondente, por exemplo `android-v1.0.0-2`.

O fluxo recusa uma etiqueta que não bata com a versão e com o versionCode do commit.
