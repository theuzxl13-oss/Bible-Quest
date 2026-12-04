# Bible Quest 1.0 — Correções editoriais da auditoria ARC 1911

**Data:** 29/11/2026
**Branch:** `claude/bible-quest-android`
**Relatório-base:** `docs/relatorios/AUDITORIA_EDITORIAL_ARC1911.md` (commit `dd095b2`)
**Autorização:** formal, do proprietário, em 29/11/2026.

## 1. Resumo

| O que | Resultado |
|---|---|
| Itens corrigidos das seções 3 e 4 | **22 de 22** |
| Êxodo 3:14 e pergunta `mo-07` | Corrigidos para "SEREI O QUE SEREI". Resposta: **SEREI**. Alternativas erradas: **SOU**, **ESTOU** e **FUI** |
| Enoque, fora das seções 3 e 4 | Ficha da Biblioteca e pista de `co-01` corrigidas |
| Referências complementadas (Anexo B) | 8, mais `ge-09`, que está entre os 22 itens |
| Marcação "Em revisão contra a fonte" | **Mantida**, com um teste que impede a retirada antes da conferência no fac-símile |
| IDs, ordem, respostas aprovadas, progressão, recompensas, saves, mapas, pinturas, personagens, arquitetura, livros em preparação | **Inalterados** |
| Testes | 30 arquivos e 342 testes passando, 32 deles novos |
| Typecheck | Passa |
| Build web | Passa |
| Build Android | Passa: APK de depuração gerado e testado no emulador Android 16 (API 36) no GitHub Actions |

## 2. Arquivos alterados

| Arquivo | Alterações |
|---|---|
| `src/data/story/genesis.ts` | 7 passagens: Gn 2:18, 5:24, 13:8, 15:6, 28:12, 41:16, 50:20 |
| `src/data/story/exodo.ts` | 2 passagens: Êx 3:14, 14:14 |
| `src/data/questions/moises.ts` | `mo-07`, `mo-18`; referência de `mo-11` |
| `src/data/questions/genesis-extra.ts` | `hm-01`, `ed-02`, `co-05`, `je-04`; pista de `co-01`; referência de `je-08` |
| `src/data/questions/abraao.ts` | `ab-08` |
| `src/data/questions/jose.ts` | `jo-12`, `jo-19`; referências de `jo-01` e `jo-04` |
| `src/data/questions/genesis-fases.ts` | `ma-01`; referência de `ab-27` |
| `src/data/questions/geral.ts` | `lv-03`, `lv-05`; referências de `ge-09`, `ge-01`, `ge-04` e `lv-14` |
| `src/data/library/characters.ts` | Resumo da ficha de Enoque |
| `src/test/arc1911.test.ts` | **Novo.** Testes desta correção |

**Commits:**
- `8f17c89`: conteúdo;
- `83dc3e4`: testes;
- este relatório, num commit de documentação.

## 3. Os 22 itens corrigidos

### 3.1 Passagens do Modo História (9)

| # | Referência | Antes | Depois |
|---|---|---|---|
| 6 | Gênesis 2:18 | …far-lhe-ei uma **adjutora**… | …far-lhe-ei uma **ajudadora** que esteja como diante dele. |
| 10 | Gênesis 5:24 | …e **não se viu mais**… | E andou Enoque com Deus; e **não estava mais**, porquanto Deus para si o tomou. |
| 19 | Gênesis 13:8 | …porque **irmãos somos**. | …porque **irmãos varões somos**. |
| 21 | Gênesis 15:6 | …e **foi-lhe imputado** isto por justiça. | E creu ele no Senhor, e **imputou-lhe** isto por justiça. |
| 24 | Gênesis 28:12 | …eis uma escada posta na terra… | E sonhou: e eis uma escada **era** posta na terra, cujo topo tocava nos céus; e eis que os anjos de Deus subiam e desciam por ela. |
| 28 | Gênesis 41:16 | Isso não está em mim; Deus dará resposta de paz a Faraó. | **Sem mim é isso; Deus responderá paz a Faraó.** |
| 30 | Gênesis 50:20 | …porém Deus o **tornou em bem**. | Vós bem intentastes mal contra mim, porém Deus o **intentou para bem**. |
| 33 | Êxodo 3:14 | E disse Deus a Moisés: **EU SOU O QUE SOU**. | E disse Deus a Moisés: **SEREI O QUE SEREI**. |
| 36 | Êxodo 14:14 | …e **vós** vos calareis. | O Senhor pelejará por vós, e vos calareis. |

### 3.2 Perguntas "Complete o versículo" (9)

| ID | Antes | Depois | Resposta |
|---|---|---|---|
| `mo-07` | EU SOU O QUE ____. (SOU · VIVE · REINA · FALA) | E disse Deus a Moisés: **SEREI O QUE ____**. (**SEREI** · SOU · ESTOU · FUI) | **SEREI**, a única correta |
| `hm-01` | …uma adjutora… | …uma **ajudadora**… | só (mantida) |
| `co-05` | …e não se viu mais… | …e **não estava mais**… | Deus (mantida) |
| `je-04` | …eis uma ____ posta… | …eis uma ____ **era** posta… | escada (mantida) |
| `ab-08` | …e foi-lhe imputado isto por ____. | …e **imputou-lhe** isto por ____. | justiça (mantida) |
| `jo-12` | Isso não está em mim; Deus dará resposta de ____ a Faraó. | **Sem mim é isso; Deus responderá ____ a Faraó.** | paz (mantida) |
| `jo-19` | …porém Deus o tornou em ____. | …porém Deus o **intentou para** ____. | bem (mantida) |
| `mo-18` | …e vós vos ____. | …e vos ____. | calareis (mantida) |
| `ed-02` | …toda árvore agradável… | …toda **a** árvore agradável… | vida (mantida) |

Em `mo-07`, foram preservados:
- o ID;
- o tipo (`complete`);
- a fase (`ex-sarca`);
- a dificuldade;
- a referência;
- a explicação ("Deus revela seu nome a Moisés…"), que é compatível com a redação de 1911;
- a posição da resposta (`answer: 0`).

### 3.3 Demais perguntas (4)

| ID | Antes | Depois |
|---|---|---|
| `lv-05` | "O amor é sofredor, é benigno" | "**A caridade é sofredora, é benigna**" (resposta 1 Coríntios mantida) |
| `lv-03` | "…e há tempo para todo o propósito debaixo do céu" | "Tudo tem o seu tempo determinado, **e todo o propósito debaixo do céu tem o seu tempo**" (resposta Eclesiastes mantida) |
| `ma-01` | Enoque = "Andou com Deus e não se viu mais" | Enoque = "Andou com Deus e **não estava mais**" |
| `ge-09` | Referência: 1 Samuel 10:1; 16:13 | Referência: **1 Samuel 10:1, 24; 11:15; 16:13** (pergunta e resposta "Falso" mantidas) |

## 4. Enoque

| Local | Antes | Depois |
|---|---|---|
| `src/data/library/characters.ts`, ficha de Enoque | Gênesis diz que andou com Deus e **não se viu mais**… | Gênesis diz que andou com Deus e **não estava mais**, porque Deus para si o tomou. |
| `co-01`, 3ª pista | Não fui mais visto, porque Deus para si me tomou. | **Já não estava mais**, porque Deus para si me tomou. |

Corrigi a pista porque ela reproduzia, em primeira pessoa, a redação moderna. A resposta (Enoque) e as outras pistas não mudaram.

Não resta nenhuma ocorrência de "não se viu mais" no conteúdo: perguntas, passagens e Biblioteca. Um teste confere isso.

## 5. Referências complementadas (Anexo B)

Só foram alteradas as referências que não cobriam uma informação usada na pergunta ou na explicação. Perguntas, respostas e alternativas não mudaram.

| ID | Antes | Depois | Informação que faltava cobrir |
|---|---|---|---|
| `je-08` | Gênesis 25:27; 29:10, 16 | Gênesis **25:24–27**; 29:10, 16 | Rebeca, mãe dos gêmeos |
| `ab-27` | Gênesis 16:1, 7, 15 | Gênesis 16:1, **6–7**, 15 | A fuga de Agar |
| `jo-01` | Gênesis 37:2–3 | Gênesis **30:24**; 37:2–3 | Raquel, mãe de José (citada na explicação) |
| `jo-04` | Gênesis 37:21–22 | Gênesis **35:23**; 37:21–22 | Rúben, primogênito |
| `mo-11` | Êxodo 7:20 | Êxodo **7:19–20** | Arão estende a vara |
| `ge-01` | 1 Samuel 16:11–13; 17:49–50 | 1 Samuel **16:1**, 11–13; 17:49–50 | Belém |
| `ge-04` | 1 Reis 3:9; 6:1, 14 | 1 Reis **2:12**; 3:9; 6:1, 14 | Salomão, filho de Davi |
| `lv-14` | Neemias 2:17–18; 6:15 | Neemias **1:11**; 2:17–18; 6:15 | Neemias, copeiro do rei (citado na explicação) |

**Ficaram sem alteração**, por serem só observações editoriais:
- `cr-09`, `cr-12`, `cr-15`, `jo-03`;
- `lv-11`, `no-03`, `no-10`;
- `ge-10`, `ge-16`, `ge-18`.

Todas as referências novas foram conferidas: os versículos existem na ARC 1911 (fonte PV da auditoria).

## 6. Testes e validação

| Verificação | Comando | Resultado |
|---|---|---|
| Typecheck | `npm run typecheck` | ✅ Sem erros |
| Testes | `npm test` | ✅ 30 arquivos, 342 testes, 32 deles novos em `arc1911.test.ts` |
| Build web | `npm run build` | ✅ |
| Build web para Android | `npm run build:android` | ✅ |
| Build Android nativo (APK de depuração) e teste no emulador Android 16 (API 36) | Fluxo `android.yml` no GitHub Actions, commit `83dc3e4`. Este ambiente não tem Android SDK. | ✅ Execução 46301208406: o job "Testes, build e APK de depuração" e o job "Teste no emulador Android 16 (API 36)" terminaram com sucesso. https://github.com/theuzxl13-oss/Bible-Quest/actions/runs/46301208406 |

**O que `src/test/arc1911.test.ts` verifica:**

1. **`mo-07`:**
   - ID, tipo, fase e referência preservados;
   - alternativas exatamente `SEREI, SOU, ESTOU, FUI`;
   - "SEREI" é a resposta e aparece uma única vez;
   - as 4 alternativas são distintas;
   - a lacuna preenchida reproduz "E disse Deus a Moisés: SEREI O QUE SEREI.";
   - a passagem da fase também usa "SEREI O QUE SEREI".
2. **As outras 8 passagens corrigidas** têm o texto exato aprovado.
3. **Nenhuma das 16 redações divergentes** da auditoria aparece em perguntas, passagens ou Biblioteca. Entre elas: "EU SOU", "adjutora", "não se viu mais", "foi-lhe imputado", "tornou em", "não está em mim", "e vós vos", "toda árvore", "O amor é sofredor" e "Não fui mais visto".
4. **Todas as 197 perguntas:**
   - a resposta aponta para uma alternativa válida;
   - não há alternativas repetidas (sem diferenciar maiúsculas);
   - não há itens repetidos em "ordem" nem pares repetidos em "memória" e "relacionar";
   - cada "Complete o versículo" tem uma única lacuna.
5. **As respostas das perguntas corrigidas não mudaram**, e `ge-09` continua "Falso".
6. **A marcação "Em revisão contra a fonte" continua** na nota da fonte bíblica.

Nenhum teste existente foi modificado, inclusive os testes de proteção.

## 7. Pendências

1. **Conferência no fac-símile impresso da ARC 1911.** Faltam os 9 trechos da seção 3.1:
   - Gn 2:18, 5:24, 13:8, 15:6, 28:12, 41:16, 50:20;
   - Êx 3:14, 14:14.

   A correção seguiu a transcrição do Projeto Gutenberg nº 62383, confirmada em duas cópias independentes. Ainda falta a conferência contra a página impressa. Até lá, a marcação "Em revisão contra a fonte" fica em `src/data/story/index.ts:36`, `src/pages/About.tsx:57` e `src/data/questions/geral.ts:6`.
2. **CHANGELOG, README e ROADMAP não foram atualizados.** Segui a regra A21 da preparação da 1.0, que pede não mexer nesses arquivos. Se você quiser registrar esta correção neles, basta autorizar.
3. Nada foi publicado:
   - sem merge para `main`;
   - sem envio à Play Console;
   - sem alteração no site oficial, que só é publicado a partir da `main`.
