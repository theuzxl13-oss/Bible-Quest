# Bible Quest — Prévia em /previa/ no GitHub Pages do repositório Bible-Quest

**Data:** 30/11/2026 · **Branch:** `claude/bible-quest-android` · **Commit da implementação:** `8377b0d`
**Endereço da prévia:** `https://theuzxl13-oss.github.io/Bible-Quest/previa/` · **Site oficial (inalterado):** `https://theuzxl13-oss.github.io/Bible-Quest/`
**Situação:** implementado e testado. **Nada foi publicado.** A publicação depende de uma autorização do proprietário (seção 6).

## 1. Auditoria dos fluxos atuais

| Fluxo | Função | Publica no Pages? |
|---|---|---|
| `deploy.yml` | Verifica todas as branches; **publica o site oficial só a partir do `main`** (`upload-pages-artifact` + `deploy-pages`, grupo `pages-producao`) | Sim, só do `main` |
| `previa.yml` | Prévia num **outro repositório** (`bible-quest-previa`), que não existe; sem o segredo `PREVIA_DEPLOY_KEY`, só gera um artefato | Não |
| `android*.yml` | APK, AAB e verificações Android | Não |

**Restrição técnica do GitHub Pages.** Com a fonte "GitHub Actions", cada publicação substitui **o site inteiro** pelo pacote enviado. Não existe publicação parcial de uma subpasta. Por isso, publicar só a prévia apagaria o site oficial. Esta solução **nunca** faz isso: ela sempre envia o site completo.

**Reprodutibilidade conferida.** O build do `main` atual (`8432066`) é idêntico, byte a byte, ao site no ar: **106 de 106 arquivos iguais**. Conferi isso aqui e também no executor do GitHub. Isso permite remontar o site oficial com segurança.

## 2. Solução

Novo fluxo **`.github/workflows/pages-previa.yml`**, que roda a cada push de código na branch `claude/bible-quest-android`.

1. **Montar o pacote completo:**
   - **raiz** = site oficial, gerado do `main` com os mesmos comandos do `deploy.yml` (`npm ci` + `npm run build`);
   - **`/previa/`** = prévia, gerada da branch `claude/bible-quest-android` (`npm run build:previa`, depois de typecheck e testes).
2. **Travas antes de montar e de publicar:**
   - a raiz é comparada **byte a byte** com o site oficial no ar (`tools/pages/conferir-oficial.cjs`); qualquer diferença ou arquivo faltando impede a publicação;
   - a última publicação oficial (`deploy.yml`) precisa ter saído **com sucesso do mesmo commit do `main`** usado na montagem, e não pode haver outra em andamento ou na fila (`tools/pages/conferir-publicacao-oficial.sh`); isso garante que não sobra nem falta arquivo oficial;
   - se o `main` mudar entre a montagem e a publicação, nada é publicado;
   - o site oficial não pode ter uma pasta `previa/` própria.
3. **Publicar**, só com a variável **`PREVIA_PAGES_ATIVA = sim`**, no mesmo ambiente `github-pages` usado pelo `deploy.yml`.
4. **Conferir depois de publicar:**
   - a raiz continua idêntica ao site oficial;
   - `/previa/previa.json` mostra o commit publicado.

**Execuções simultâneas:**
- as montagens da prévia cancelam a anterior (grupo `pages-previa`);
- a publicação nunca é cancelada no meio (grupo `pages-previa-publicacao`);
- o grupo `pages-producao` do site oficial **não** é usado, para não correr o risco de o GitHub cancelar uma publicação oficial que esteja na fila;
- o choque com uma publicação oficial é evitado pelas travas: o fluxo verifica que não há `deploy.yml` em andamento, e que o `main` e o site no ar são os mesmos da montagem, imediatamente antes de publicar.

**Dados do jogador:** a prévia grava no prefixo `bible-quest-previa:v1:` e nunca toca o progresso do site oficial (`bible-quest:v1:`).

## 3. Arquivos alterados

| Arquivo | Mudança |
|---|---|
| `.github/workflows/pages-previa.yml` | **Novo.** Fluxo da prévia em `/previa/` |
| `tools/pages/conferir-oficial.cjs` | **Novo.** Comparação byte a byte da raiz com o site no ar |
| `tools/pages/conferir-publicacao-oficial.sh` | **Novo.** Confere a última publicação oficial e se há alguma em andamento |
| `src/test/pages-previa.test.ts` | **Novo.** 7 testes de proteção |
| `docs/relatorios/PREVIA_EM_SUBPASTA.md` e `.pdf` | Este relatório |

**Não foram alterados:**
- `deploy.yml`, `previa.yml` e os fluxos Android;
- o conteúdo do jogo, o domínio e o endereço oficial.

## 4. Testes

### Locais
O pacote composto foi servido em `/Bible-Quest/`, como no Pages, e testado no Chromium.

| Verificação | Resultado |
|---|---|
| Raiz contra o site no ar | ✅ 106/106 idênticos |
| Teste negativo: `index.html` alterado | ✅ Detectado ("diferente do site oficial"); trava falha |
| Teste negativo: commit do `main` diferente da última publicação oficial | ✅ Detectado; trava falha |
| Prévia em `/Bible-Quest/previa/`, celular e computador: 8 telas abertas pela navegação e recarregadas (painel, História, Quiz, guarda-roupa, Biblioteca, Linha do tempo, treino, configurações) | ✅ Todas |
| Pinturas, personagens 3D e fontes da prévia | ✅ 13 imagens, 2 modelos (masculino e feminino), 3 fontes |
| Caminhos relativos | ✅ A prévia só pede arquivos de `/Bible-Quest/previa/`; o oficial só pede da raiz, nunca de `/previa/`. Nenhum erro 404 |
| Título e indexação | ✅ Oficial: "Bible Quest — Uma jornada pelas Escrituras". Prévia: "Bible Quest — Prévia de desenvolvimento", `noindex` |
| Dados do site oficial depois de usar a prévia | ✅ Intactos |
| Typecheck, 349 testes (31 arquivos), `build`, `build:previa` | ✅ |

### No GitHub Actions
[Execução 46491202301](https://github.com/theuzxl13-oss/Bible-Quest/actions/runs/46491202301), commit `8377b0d`:

| Passo | Resultado |
|---|---|
| Montar o pacote | ✅ 106 arquivos oficiais + 110 da prévia = 216 |
| Última publicação oficial | ✅ Saiu do `main` `8432066` (execução 45202917665), sem outra em andamento |
| Raiz contra o site no ar | ✅ 106 de 106 idênticos |
| Publicar | ⏭️ **Pulado**, como esperado (sem `PREVIA_PAGES_ATIVA`) |
| Site oficial depois | ✅ Responde 200, sem alteração. `/previa/` ainda responde 404 |

## 5. Limitações

- **Uma publicação oficial apaga `/previa/` temporariamente.** O `deploy.yml` (no `main`) publica só o site oficial. O site oficial não é afetado, e a prévia volta no próximo push de código nesta branch, ou em **Actions → "Prévia em /previa/…" → Re-run all jobs**. Para que o `deploy.yml` também inclua a prévia, seria preciso alterá-lo e levar a mudança ao `main`, o que não foi feito.
- **Disparo só por push.** O botão "Run workflow" só aparece para fluxos que existem no `main`. Enquanto isso, use "Re-run all jobs" numa execução existente ou um novo push.
- **Main alterado sem publicação.** Se o `main` mudar e a publicação oficial falhar, a prévia **não publica**, de propósito, até o site oficial estar em dia.
- **Mesmo domínio do site oficial.** Os dados ficam separados pelo prefixo; a cota do navegador (~5 MB) é compartilhada, o que não afeta o tamanho atual dos dados. A prévia é pública para quem tiver o link (`noindex` evita buscadores).
- **`previa.yml`**, o fluxo antigo para outro repositório, continua inofensivo: sem segredo, não publica. Pode ser removido mais tarde, se você autorizar.

## 6. Como será feita a publicação

Duas configurações, feitas pelo proprietário. Nenhuma envolve chave ou segredo.

1. **Permitir que a branch publique no ambiente do Pages:**
   - vá em **Bible-Quest → Settings → Environments → `github-pages` → Deployment branches and tags**;
   - se estiver em "Selected branches and tags", clique em **Add deployment branch or tag rule**;
   - escolha **Branch**, digite **`claude/bible-quest-android`** e clique em **Add rule**;
   - mantenha a regra do `main`.
   - Se a opção já for "No restriction", nada precisa mudar.
2. **Autorizar a publicação:**
   - vá em **Bible-Quest → Settings → Secrets and variables → Actions → aba Variables → New repository variable**;
   - Name: **`PREVIA_PAGES_ATIVA`**;
   - Value: **`sim`**.
3. **Publicar:**
   - em **Actions → "Prévia em /previa/ (GitHub Pages deste repositório)" → execução 46491202301 → Re-run all jobs**;
   - ou me avise, e eu envio um push que dispara o fluxo.
4. **Validar:** abrir `https://theuzxl13-oss.github.io/Bible-Quest/previa/` em 1 a 2 minutos. O fluxo já confere o site oficial e a prévia depois de publicar. Eu repito o teste completo da seção 4 no endereço real.

**Para suspender a prévia:** apague a variável `PREVIA_PAGES_ATIVA` ou mude o valor dela. A próxima publicação oficial remove `/previa/`.
