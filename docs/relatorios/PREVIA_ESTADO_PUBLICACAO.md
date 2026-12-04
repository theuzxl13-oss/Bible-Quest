# Bible Quest — Estado da publicação da prévia visual

**Data:** 30/11/2026
**Branch de origem:** `claude/bible-quest-android` (commit `4d7b730`)
**Destino planejado:** `https://theuzxl13-oss.github.io/bible-quest-previa/`
**Natureza:** verificação. Nada foi publicado, nenhum segredo foi lido ou exposto, e nem o `deploy.yml` nem a `main` foram alterados.

## 1. Resultado

**A prévia ainda não pode ir ao ar.** O fluxo está pronto, mas faltam duas configurações que só o proprietário da conta pode fazer:
1. criar o repositório `theuzxl13-oss/bible-quest-previa`;
2. cadastrar o segredo `PREVIA_DEPLOY_KEY`.

O endereço da prévia responde **404** hoje.

## 2. O que foi verificado

| Item | Situação | Evidência |
|---|---|---|
| Fluxo `.github/workflows/previa.yml` | ✅ Pronto | Roda a cada push na branch `claude/bible-quest-android` (exceto mudanças só de documentação) e também à mão |
| Origem | ✅ `claude/bible-quest-android` | Gatilho `push: branches: ['claude/bible-quest-android']` |
| Última execução | ✅ Sucesso | [Execução 46301208482](https://github.com/theuzxl13-oss/Bible-Quest/actions/runs/46301208482), commit `83dc3e4`, com as correções ARC 1911: 342 testes passando, pacote gerado e conferido |
| Pacote gerado | ✅ | Artefato `bible-quest-previa` (15,2 MB), disponível até 06/12/2026 |
| Publicação | ❌ Não publicada | Aviso do fluxo: *"Prévia gerada, mas não publicada: falta o segredo PREVIA_DEPLOY_KEY"* |
| Repositório `theuzxl13-oss/bible-quest-previa` | ❌ Não existe, ou não está acessível | Não aparece entre os repositórios da conta. O GitHub responde "não encontrado". |
| Endereço da prévia | ❌ 404 | `https://theuzxl13-oss.github.io/bible-quest-previa/` |
| Proteções do destino | ✅ | O fluxo publica **só** no repositório da prévia. Se o destino fosse o próprio `Bible-Quest`, ele falharia. Não usa o GitHub Pages deste repositório. |
| Site oficial | ✅ Intocado | O `deploy.yml` só publica a partir da `main`; nas branches `claude/**` as etapas de publicação ficam puladas |
| Dados do jogador | ✅ Separados | A prévia grava em `bible-quest-previa:v1:` e nunca lê nem altera `bible-quest:v1:` (o progresso do site oficial) |

## 3. Teste local do pacote (mesma estrutura do GitHub Pages)

Para garantir que a prévia vai abrir quando o destino existir, gerei o pacote do commit `4d7b730` (`npm run build:previa`). Servi o pacote no subdiretório `/bible-quest-previa/` e rodei o teste da prévia (`docs/relatorios/evidencias/previa-desenvolvimento/testar-previa.cjs`) no Chromium, em celular (412 × 915) e computador (1366 × 820).

| Verificação | Resultado |
|---|---|
| Título, `noindex` e commit no pacote | ✅ "Bible Quest — Prévia de desenvolvimento", commit `4d7b730` |
| 8 telas, abertas pela navegação e por atualização da página: painel, História, Quiz, guarda-roupa, Biblioteca, Linha do tempo, treino e configurações | ✅ Todas, nos dois tamanhos |
| Pinturas do mapa, personagens 3D e fontes | ✅ 13 imagens, 2 modelos (masculino e feminino) e 3 fontes carregados |
| Dados do site oficial | ✅ Intactos |
| Falhas | Nenhuma |

## 4. Passo a passo para o proprietário

Faça os passos uma vez, na ordem. Nenhum valor de chave deve ser colado no chat nem no repositório.

1. **Criar o repositório da prévia:**
   - endereço: `https://github.com/new`;
   - dono: `theuzxl13-oss`;
   - nome: **`bible-quest-previa`**;
   - visibilidade: **Public** (o GitHub Pages gratuito exige);
   - **não** marque README, `.gitignore` nem licença.
2. **Gerar uma chave só para a prévia**, no seu computador (PowerShell, Prompt de Comando ou Terminal):

   ```bash
   ssh-keygen -t ed25519 -C "previa-bible-quest" -f previa-bible-quest -N ""
   ```

   O comando cria dois arquivos: `previa-bible-quest` (privado) e `previa-bible-quest.pub` (público).
3. **No repositório `bible-quest-previa`:**
   - vá em **Settings → Deploy keys → Add deploy key**;
   - título: `Fluxo da prévia`;
   - Key: o conteúdo de **`previa-bible-quest.pub`**;
   - marque **Allow write access** e salve.
4. **No repositório `Bible-Quest`:**
   - vá em **Settings → Secrets and variables → Actions → New repository secret**;
   - Name: **`PREVIA_DEPLOY_KEY`**;
   - Secret: o conteúdo inteiro de **`previa-bible-quest`** (o arquivo privado, com as linhas `-----BEGIN OPENSSH PRIVATE KEY-----` e `-----END OPENSSH PRIVATE KEY-----`);
   - salve e **apague os dois arquivos** do computador.
5. **Rodar o fluxo**, de uma destas formas:
   - em **Bible-Quest → Actions → "Prévia de desenvolvimento" → Run workflow**, com a branch `claude/bible-quest-android`;
   - ou me avise, e eu disparo a execução.
6. **Ativar o GitHub Pages**, depois do passo 5, quando o repositório da prévia já tiver o branch `main`:
   - em **bible-quest-previa → Settings → Pages → Build and deployment**;
   - Source: **Deploy from a branch**;
   - Branch: **`main`**, pasta **`/ (root)`**;
   - clique em **Save**.
7. **Abrir `https://theuzxl13-oss.github.io/bible-quest-previa/`** depois de 1 a 2 minutos.

Depois disso, cada push de código na branch `claude/bible-quest-android` atualiza a prévia sozinho.

**Nome diferente para o repositório:** crie a variável **`PREVIA_REPOSITORIO`** (valor `dono/nome`) em **Bible-Quest → Settings → Secrets and variables → Actions → aba Variables**. Sem ela, o fluxo usa `theuzxl13-oss/bible-quest-previa`.

## 5. Depois da configuração

Quando você avisar que os passos 1 a 4 estão feitos, eu:
1. disparo o fluxo;
2. confiro que o destino é `theuzxl13-oss/bible-quest-previa`;
3. aguardo a ativação do Pages (passo 6);
4. testo o endereço publicado com o mesmo teste da seção 3, agora pela internet;
5. entrego o link funcional com o resultado.
