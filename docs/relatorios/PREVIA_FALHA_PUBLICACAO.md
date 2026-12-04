# Bible Quest — Investigação da falha do job "publicar" (pages-previa.yml)

**Data:** 30/11/2026
**Execução:** [46491202301](https://github.com/theuzxl13-oss/Bible-Quest/actions/runs/46491202301), commit `8377b0d`, tentativas 2 e 3
**Natureza:** investigação. Nenhum código, configuração, `deploy.yml` ou `main` foi alterado. Nada foi publicado.

## 1. Causa

O GitHub **recusou criar a implantação no ambiente `github-pages`**, porque a regra de proteção do ambiente não permite a branch `claude/bible-quest-android`.

A recusa acontece **antes de o job receber um executor**. Por isso nenhuma etapa rodou e o job durou cerca de 2 segundos.

Não é problema do workflow, das permissões, do pacote ou da variável `PREVIA_PAGES_ATIVA`. Este último ponto até tem evidência: com a variável, o job deixou de ser "pulado" (tentativa 1) e passou a ser "tentado" (tentativas 2 e 3).

## 2. Evidências

### 2.1 Anotações dos jobs que falharam (API de check-runs)

Os jobs 142129949811 (tentativa 2) e 142132664207 (tentativa 3) têm as mesmas duas anotações de falha:

> **Branch "claude/bible-quest-android" is not allowed to deploy to github-pages due to environment protection rules.**
>
> The deployment was rejected or didn't satisfy other protection rules.

### 2.2 Linha do tempo das tentativas

| Tentativa | Início | Job `montar` | Job `publicar` | Etapas do `publicar` | Executor |
|---|---|---|---|---|---|
| 1 | 19:04 | ✅ sucesso | ⏭️ pulado (variável ainda não existia) | 0 | — |
| 2 | 19:43 | ✅ sucesso | ❌ falha, 19:44:41 → 19:44:46 | 0 | nenhum |
| 3 | 19:47 | ✅ sucesso | ❌ falha, 19:48:53 → 19:48:55 | 0 | nenhum |

### 2.3 Implantações no ambiente `github-pages` (API de deployments)

| Implantação | Ref | Status registrados |
|---|---|---|
| 8176551575 (tentativa 3) | `claude/bible-quest-android` @ `8377b0d` | waiting 19:48:54 → **failure** 19:48:56 |
| 8176454148 (tentativa 2) | `claude/bible-quest-android` @ `8377b0d` | waiting 19:44:45 → **failure** 19:44:47 |
| 8002660990 (oficial, 23/11) | `main` @ `8432066` | waiting → queued → in_progress → **success** |

As implantações da branch pararam em "waiting" (verificação das regras do ambiente) e foram recusadas em 2 segundos. A do `main` passou por essa mesma fase e seguiu normalmente.

### 2.4 Outras hipóteses descartadas

| Hipótese | Situação | Evidência |
|---|---|---|
| Permissões do job (`pages: write`, `id-token: write`) | Descartada | As permissões só são usadas pelas etapas, e nenhuma etapa rodou. A mensagem é de regra do ambiente, não de permissão |
| Configuração do GitHub Pages (fonte "GitHub Actions") | Descartada | O `deploy.yml` publica com `deploy-pages` e a última publicação oficial (23/11) terminou com sucesso. O repositório é público e tem Pages ativo (`has_pages=true`) |
| Aprovação manual pendente (revisores obrigatórios) | Descartada | `pending_deployments` e `approvals` da execução estão vazios. Com revisores, o status ficaria "waiting" e não "failure" em 2 s |
| Variável `PREVIA_PAGES_ATIVA` | Descartada | É ela que fez o job deixar de ser pulado |
| Pacote ou travas do workflow | Descartada | O `montar` passou nas 3 tentativas, com 106 de 106 arquivos oficiais idênticos. As travas do `publicar` nem chegaram a rodar |
| Regra "apenas branches protegidas" | Improvável | Nem `main` nem `claude/bible-quest-android` são branches protegidas (`protected=false`), e mesmo assim o `main` publica. A regra do ambiente é, portanto, uma lista de branches selecionadas que inclui o `main` |

**Limite da investigação:** o proxy desta sessão bloqueia a leitura da configuração do ambiente e das regras de branch do Pages (`/environments/github-pages`, `/deployment-branch-policies`, `/pages`). Não consegui ver a regra exata que foi cadastrada. A recusa, porém, foi registrada pelo próprio GitHub nas tentativas de 19:44 e 19:48.

## 3. Por que a liberação feita não valeu

A regra que vale para a implantação é a de **Settings → Environments → `github-pages` → Deployment branches and tags**. Ela é avaliada no momento em que a implantação é criada (19:44:45 e 19:48:54). Causas prováveis, da mais para a menos comum:

1. **A liberação foi feita em outro lugar**, como Settings → Branches (proteção de branch) ou Settings → Rules (rulesets). Esses lugares não controlam o ambiente.
2. **A regra foi criada como "Tag"** em vez de "Branch", ou com o nome diferente de `claude/bible-quest-android` (espaço, maiúscula, `claude/**`).
3. **A regra foi salva depois de 19:48:54.** As tentativas anteriores continuam com o resultado antigo.
4. A regra foi adicionada a **outro ambiente**, que não o `github-pages`.

## 4. Correção proposta (a menor possível)

**Nenhuma mudança de código é necessária.** O workflow está correto. A correção é uma configuração do proprietário:

1. Vá em **Bible-Quest → Settings → Environments** e clique em **`github-pages`** (é esse nome exato).
2. Em **Deployment branches and tags**, confira que a opção é **Selected branches and tags**. A lista deve ter:
   - `main` (mantenha);
   - **`claude/bible-quest-android`**, do tipo **Branch**.
3. Se ela não estiver lá, ou estiver como "Tag", clique em **Add deployment branch or tag rule**:
   - Ref type: **Branch**;
   - Name pattern: **`claude/bible-quest-android`**;
   - clique em **Add rule**.
4. **Não** mude a opção para "No restriction". Isso liberaria qualquer branch para publicar no site oficial.
5. Deixe sem revisores obrigatórios, ou aprove manualmente quando o GitHub pedir.
6. Depois de salvar, rode **uma nova tentativa completa**: Actions → execução 46491202301 → **Re-run all jobs**. Use "Re-run **all** jobs", e não "failed jobs", para remontar o pacote e repetir as conferências do site oficial com o estado atual. Se preferir, me avise e eu disparo por push.

**Por que não contornar no workflow:** retirar `environment: github-pages` do job ou mudar a regra para "No restriction" faria o erro sumir. Mas isso removeria justamente a proteção que limita quem pode publicar no site oficial. Não recomendo.

## 5. Estado atual (conferido agora)

| Item | Situação |
|---|---|
| Site oficial | ✅ Inalterado: 106 de 106 arquivos idênticos ao build do `main` `8432066`; última publicação oficial: execução 45202917665, sucesso |
| `/previa/` | Ainda 404 (nada publicado) |
| `deploy.yml`, `main`, conteúdo do jogo | Inalterados |
| Testes pertinentes | ✅ `pages-previa.test.ts` + `previa.test.ts`: 11 testes passando |

## 6. Ação do proprietário

1. Corrigir ou confirmar a regra da seção 4 (só no ambiente `github-pages`).
2. Re-run all jobs na execução 46491202301, ou me avisar para disparar.
3. Se falhar de novo com a mesma mensagem, me envie um print da tela **Settings → Environments → github-pages**, sem dados sensíveis, para eu conferir a regra.
