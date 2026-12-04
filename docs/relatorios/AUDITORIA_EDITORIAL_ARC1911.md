# Bible Quest 1.0 — Auditoria editorial dos textos bíblicos (ARC 1911)

**Data:** 29/11/2026 · **Branch:** `claude/bible-quest-android` · **Natureza:** análise. Nenhum arquivo de código ou conteúdo foi alterado. As correções abaixo são **recomendações** e aguardam autorização do proprietário.

## 1. Resumo

| Grupo | Itens | APROVADO | CORREÇÃO NECESSÁRIA | FONTE NÃO CONFIRMADA |
|---|---|---|---|---|
| Passagens do Modo História (`src/data/story/`) | 37 | 28 | 9 | 0 |
| Perguntas "Complete o versículo" | 28 | 19 | 9 | 0 |
| Demais perguntas (múltipla escolha, V/F, quem sou eu, livro, ordem, memória, relacionar) | 169 | 165 | 4 | 0 |
| **Total de itens com texto** | **234** | **212** | **22** | **0** |
| Referências conferidas (existência de livro, capítulo e versículo) | 309 + 168 | 477 válidas | 0 | 0 |

**Principais conclusões:**

1. **Nove passagens não seguem a ARC 1911.** Elas trazem redações de revisões posteriores da Almeida Revista e Corrigida. O caso mais grave é **Êxodo 3:14**: o jogo diz "EU SOU O QUE SOU"; a edição de 1911 diz "SEREI O QUE SEREI". Por isso a pergunta `mo-07` tem como resposta certa uma palavra ("SOU") que não existe no texto de 1911.
2. **Risco de direitos autorais.** O jogo declara usar a ARC 1911 (domínio público). As redações divergentes coincidem com edições posteriores da ARC, que têm direitos protegidos. Corrigir esses trechos resolve também esse risco.
3. **Duas perguntas do tipo "Em qual livro está escrito…"** citam entre aspas uma redação que não é a da 1911: Eclesiastes 3:1 (`lv-03`) e 1 Coríntios 13:4 (`lv-05`, que diz "O amor" onde a 1911 diz "A caridade").
4. **Nenhuma resposta errada foi marcada como certa**, exceto em `mo-07`. Nenhuma explicação contradiz o texto. Nenhuma referência aponta para versículo inexistente.
5. Nove perguntas têm referência **incompleta**: uma pista ou a explicação depende de um versículo vizinho que não foi citado. Oito estão aprovadas com sugestão opcional (Anexo B). Uma, `ge-09`, precisa de correção, porque o versículo citado não diz que Saul foi rei.

## 2. Fonte e método

**Fonte de referência: Almeida Revista e Corrigida, edição de 1911**, na transcrição do **Projeto Gutenberg, eBook nº 62383** (domínio público). Créditos da transcrição: Júlio Reis, abi278, Sergio Queiroz e Online Distributed Proofreading Team, a partir de imagens do original.

O site gutenberg.org recusou o acesso deste ambiente (bloqueio 403 do proxy). Por isso a conferência usou **duas cópias independentes, derivadas do eBook 62383**, fixadas em commits:

| Sigla | Repositório e commit | Caminho | Observação |
|---|---|---|---|
| **PV** (primária) | `palavravivabr/palavraviva` @ `1faa98b772e8b6566af8d56da97319a557abc2a2` | `content-src/versoes/a1911/<livro>/<livro>-<cap>.json` | Importada de `pg62383.txt` (SHA-256 `bf9c6053bfb441d117a2a128d4edec9fbe935f415bc8f7bf4e1f3f9121790215`) pelo script `scripts/import-gutenberg-almeida.py`; créditos em `CREDITS.md`; grafia histórica preservada |
| **DM** (secundária) | `damarals/biblias` @ `94ec6c4411653bc1fab20bc7771286c3aaaccc1d` | `data/canonical/ALM1911/<CÓDIGO>.json` | Usada para confirmar a PV |

**Confirmação cruzada PV × DM:** foram comparados 2.009 versículos distintos. Depois de normalizar apóstrofos, espaços e pontuação final, restaram 54 diferenças. Todas são artefatos de digitalização ou formatação (asteriscos, "SENHOR" em maiúsculas, hifenização, erros de OCR como "Lepois"). **Nenhuma é diferença de tradução**, e nenhuma afeta os trechos corrigidos neste relatório.

**Critério de aprovação.** O jogo declara "ortografia atualizada" (`src/data/story/index.ts:36`). Por isso foram aceitas:
- grafia (creou → criou, Pharaó → Faraó, d'elle → dele);
- pontuação (dois-pontos → ponto e vírgula);
- nomes próprios na forma atual (Jacob → Jacó, Cão → Cam);
- trechos parciais de um versículo, quando literais.

**Não** foram aceitas troca, inclusão ou omissão de palavras.

**Etapas:**
1. Extração automática de todo o conteúdo dos arquivos do jogo: 37 passagens, 24 fases e 197 perguntas.
2. Para cada item, leitura dos versículos da referência na 1911.
3. Validação automática de todas as referências: 309 das fases, passagens e perguntas, e 168 da Biblioteca e da Linha do tempo.
4. Revisão manual de cada pergunta: resposta, alternativas, pistas e explicação.

**Limite:** a conferência é contra transcrições digitais do Gutenberg 62383, e não contra o fac-símile impresso. Recomenda-se conferir os 9 trechos corrigidos no fac-símile antes da publicação, como verificação final.

## 3. Passagens do Modo História que precisam de correção

| # | Arquivo | Referência | Texto atual | Texto conferido (ARC 1911, fonte PV, confirmado na DM) | Problema | Correção recomendada (ortografia atualizada) | Situação |
|---|---|---|---|---|---|---|---|
| 6 | `src/data/story/genesis.ts:56` | Gênesis 2:18 | Não é bom que o homem esteja só; far-lhe-ei uma **adjutora** que esteja como diante dele. | E disse o Senhor Deus: Não é bom que o homem esteja só: far-lhe-hei uma **ajudadora** que esteja como diante d'elle. | Transcrição incorreta (palavra trocada) | Não é bom que o homem esteja só; far-lhe-ei uma ajudadora que esteja como diante dele. | CORREÇÃO NECESSÁRIA |
| 10 | `src/data/story/genesis.ts:155` | Gênesis 5:24 | E andou Enoque com Deus; e **não se viu mais**, porquanto Deus para si o tomou. | E andou Enoch com Deus; e **não estava mais**; porquanto Deus para si o tomou. | Transcrição incorreta | E andou Enoque com Deus; e não estava mais, porquanto Deus para si o tomou. | CORREÇÃO NECESSÁRIA |
| 19 | `src/data/story/genesis.ts:320` | Gênesis 13:8 | Ora, não haja contenda entre mim e ti e entre os meus pastores e os teus pastores, porque **irmãos somos**. | E disse Abrão a Lot: Ora não haja contenda entre mim e ti, e entre os meus pastores e os teus pastores, porque **irmãos varões somos**. | Palavra omitida | Ora, não haja contenda entre mim e ti e entre os meus pastores e os teus pastores, porque irmãos varões somos. | CORREÇÃO NECESSÁRIA |
| 21 | `src/data/story/genesis.ts:344` | Gênesis 15:6 | E creu ele no Senhor, e **foi-lhe imputado** isto por justiça. | E creu elle no Senhor, e **imputou-lhe** isto por justiça. | Transcrição incorreta | E creu ele no Senhor, e imputou-lhe isto por justiça. | CORREÇÃO NECESSÁRIA |
| 24 | `src/data/story/genesis.ts` (fase `gn-jaco-esau`, ref. na linha 392) | Gênesis 28:12 | E sonhou: e eis uma escada posta na terra… | E sonhou: e eis uma escada **era** posta na terra, cujo topo tocava nos céus: e eis que os anjos de Deus subiam e desciam por ella; | Palavra omitida | E sonhou: e eis uma escada era posta na terra, cujo topo tocava nos céus; e eis que os anjos de Deus subiam e desciam por ela. | CORREÇÃO NECESSÁRIA |
| 28 | `src/data/story/genesis.ts:463` | Gênesis 41:16 | **Isso não está em mim; Deus dará resposta de paz** a Faraó. | E respondeu José a Pharaó, dizendo: **Sem mim é isso: Deus responderá paz** a Pharaó. | Redação de outra edição | Sem mim é isso; Deus responderá paz a Faraó. | CORREÇÃO NECESSÁRIA |
| 30 | `src/data/story/genesis.ts:485` | Gênesis 50:20 | Vós bem intentastes mal contra mim, porém Deus o **tornou em bem**. | Vós bem intentastes mal contra mim, porém Deus o **intentou para bem**, para fazer como está n'este dia… | Redação de outra edição | Vós bem intentastes mal contra mim, porém Deus o intentou para bem. | CORREÇÃO NECESSÁRIA |
| 33 | `src/data/story/exodo.ts:41` | Êxodo 3:14 | E disse Deus a Moisés: **EU SOU O QUE SOU**. | E disse Deus a Moysés: **SEREI O QUE SEREI**. Disse mais: Assim dirás aos filhos d'Israel: SEREI me enviou a vós. | Redação de outra edição (divergência de sentido) | E disse Deus a Moisés: SEREI O QUE SEREI. | CORREÇÃO NECESSÁRIA (prioridade alta) |
| 36 | `src/data/story/exodo.ts:86` | Êxodo 14:14 | O Senhor pelejará por vós, e **vós** vos calareis. | O Senhor pelejará por vós, e vos calareis. | Palavra acrescentada | O Senhor pelejará por vós, e vos calareis. | CORREÇÃO NECESSÁRIA |

As outras 28 passagens estão **APROVADAS** (Anexo A): diferem da 1911 apenas em grafia ou pontuação, ou são trechos literais de um versículo. Os trechos parciais são Gn 1:31, 6:9, 11:4, 11:9, 15:5, 18:14, 22:8, 32:28, 39:2, 45:4 e Êx 2:10, 3:5, 5:1, 12:13.

**Nota sobre Êxodo 3:14.** A fase `ex-sarca` comenta: "Deus revela seu nome a Moisés em Êxodo 3:14" (`src/data/story/exodo.ts:45`). Essa frase continua compatível com a redação de 1911. Não há outra ocorrência de "EU SOU" no conteúdo, além da passagem e da pergunta `mo-07`.

## 4. Perguntas que precisam de correção

### 4.1 "Complete o versículo" (9)

| ID e arquivo | Referência | Versículo atual da pergunta | ARC 1911 | Problema | Correção recomendada | Resposta continua certa? | Situação |
|---|---|---|---|---|---|---|---|
| `mo-07` `src/data/questions/moises.ts:48` | Êxodo 3:14 | E disse Deus a Moisés: EU SOU O QUE ____. (resposta: **SOU**; opções SOU, VIVE, REINA, FALA) | SEREI O QUE SEREI | **A resposta marcada como certa não existe na 1911** | Versículo: "E disse Deus a Moisés: SEREI O QUE ____." Resposta: **SEREI**. As alternativas erradas precisam ser revistas com autorização (por exemplo, formas verbais que não estão no texto). | **Não** | CORREÇÃO NECESSÁRIA (prioridade alta) |
| `hm-01` `src/data/questions/genesis-extra.ts:7` | Gênesis 2:18 | …far-lhe-ei uma **adjutora**… | …uma **ajudadora**… | Transcrição incorreta | Trocar "adjutora" por "ajudadora" | Sim ("só") | CORREÇÃO NECESSÁRIA |
| `co-05` `src/data/questions/genesis-extra.ts:140` | Gênesis 5:24 | …e **não se viu mais**… | …e **não estava mais**… | Transcrição incorreta | "E andou Enoque com ____; e não estava mais, porquanto Deus para si o tomou." | Sim ("Deus") | CORREÇÃO NECESSÁRIA |
| `je-04` `src/data/questions/genesis-extra.ts:221` | Gênesis 28:12 | E sonhou: e eis uma ____ posta na terra… | …eis uma escada **era** posta… | Palavra omitida | "E sonhou: e eis uma ____ era posta na terra, cujo topo tocava nos céus." | Sim ("escada") | CORREÇÃO NECESSÁRIA |
| `ab-08` `src/data/questions/abraao.ts:61` | Gênesis 15:6 | …e **foi-lhe imputado** isto por ____. | …e **imputou-lhe** isto por justiça. | Transcrição incorreta | "E creu ele no Senhor, e imputou-lhe isto por ____." | Sim ("justiça") | CORREÇÃO NECESSÁRIA |
| `jo-12` `src/data/questions/jose.ts:96` | Gênesis 41:16 | Isso não está em mim; Deus dará resposta de ____ a Faraó. | Sem mim é isso: Deus responderá paz a Pharaó. | Redação de outra edição | "Sem mim é isso; Deus responderá ____ a Faraó." | Sim ("paz") | CORREÇÃO NECESSÁRIA |
| `jo-19` `src/data/questions/jose.ts:153` | Gênesis 50:20 | …porém Deus o tornou em ____. | …porém Deus o intentou para bem… | Redação de outra edição | "Vós bem intentastes mal contra mim, porém Deus o intentou para ____." | Sim ("bem") | CORREÇÃO NECESSÁRIA |
| `mo-18` `src/data/questions/moises.ts:140` | Êxodo 14:14 | …e **vós** vos ____. | …e vos calareis. | Palavra acrescentada | "O Senhor pelejará por vós, e vos ____." | Sim ("calareis") | CORREÇÃO NECESSÁRIA |
| `ed-02` `src/data/questions/genesis-extra.ts:37` | Gênesis 2:9 | …fez brotar da terra **toda árvore** agradável… | …fez brotar da terra **toda a arvore** agradavel… | Artigo omitido (menor) | "…toda a árvore agradável à vista e boa para comida…" | Sim ("vida") | CORREÇÃO NECESSÁRIA (menor) |

As outras 19 perguntas "Complete o versículo" estão **APROVADAS**: `cr-02`, `cr-09`, `cr-16`, `ca-03`, `ba-05`, `no-02`, `no-09`, `no-19`, `no-24`, `ab-03`, `ab-15`, `ab-22`, `jo-02`, `jo-07`, `mo-03`, `mo-15`, `ge-13`, `ge-14`, `ge-15`.

### 4.2 Demais perguntas (4)

| ID e arquivo | Referência | Texto atual | ARC 1911 | Problema | Correção recomendada | Situação |
|---|---|---|---|---|---|---|
| `lv-05` `src/data/questions/geral.ts:43` | 1 Coríntios 13:4 | Em qual carta está escrito: "**O amor** é **sofredor**, é benigno"? | **A caridade** é **soffredora**, é benigna: a caridade não é invejosa… | Citação entre aspas que não é da 1911 | Em qual carta está escrito: "A caridade é sofredora, é benigna"? (A explicação "capítulo do amor" pode ficar, por ser comentário.) | CORREÇÃO NECESSÁRIA |
| `lv-03` `src/data/questions/geral.ts:29` | Eclesiastes 3:1 | "Tudo tem o seu tempo determinado, **e há tempo para todo o propósito debaixo do céu**" | Tudo tem o seu tempo determinado, **e todo o proposito debaixo do céu tem o seu tempo**: | Citação entre aspas com redação de outra edição | "Tudo tem o seu tempo determinado, e todo o propósito debaixo do céu tem o seu tempo" | CORREÇÃO NECESSÁRIA |
| `ma-01` `src/data/questions/genesis-fases.ts:133` | Gênesis 5:24 (e 4:25; 5:27–29) | Par "Enoque = Andou com Deus e **não se viu mais**", numa pergunta que pede "o que Gênesis diz" | E andou Enoch com Deus; e **não estava mais**… | O enunciado atribui a Gênesis a redação moderna | "Andou com Deus e não estava mais" | CORREÇÃO NECESSÁRIA |
| `ge-09` `src/data/questions/geral.ts:190` | 1 Samuel 10:1; 16:13 | V/F: "Davi foi o primeiro rei de Israel." Falso; explicação: "O primeiro rei foi Saul, ungido por Samuel." | 10:1 fala em ungir "por capitão sobre a sua herdade" e não nomeia Saul nem usa "rei"; 10:24 ("Viva o rei!") e 11:15 ("levantaram ali a Saul por rei") sustentam a explicação | A referência não permite responder à pergunta | Referência: "1 Samuel 10:1, 24; 11:15; 16:13" (pergunta e resposta mantidas) | CORREÇÃO NECESSÁRIA (só a referência) |

**As demais 165 perguntas estão APROVADAS** (Anexo B):
- a resposta certa é sustentada pela referência;
- as alternativas erradas são de fato erradas;
- não há pergunta ambígua;
- as explicações não contradizem o texto.

Para 19 delas, o Anexo B registra observações opcionais: referências que podem ser completadas, paráfrases e nomes atualizados.

## 5. Referências

- **Existência:** todas as 309 referências de passagens, fases e perguntas existem na ARC 1911. Foram verificados livro, capítulo e versículos inicial e final de cada intervalo. O mesmo vale para as 168 referências da Biblioteca e da Linha do tempo.
- **Compatibilidade:** as referências de capítulo inteiro ou compostas cobrem os acontecimentos citados. Por exemplo:
  - "Gênesis 25–33" (`je-07`), "Êxodo 7–10" (`mo-12`), "Êxodo 2–19" (`mo-23`);
  - "Gênesis 1; 7; 12; Êxodo 12; 2 Samuel 5; 2 Reis 25" (`ge-11`);
  - "Lucas 2; 3; 6; 23; 24" (`ge-12`);
  - "1 Samuel 17" (`lv-09`), "Daniel 6" (`lv-10`), "Josué 6" (`lv-16`).
- **Observações menores** (sem correção obrigatória):
  - A ficha de Moisés na Biblioteca usa a referência "Números", o livro inteiro (`src/data/library/characters.ts:260`). É válida, mas pouco precisa.
  - "Judas 14" está correta: o livro tem um só capítulo.
  - A Linha do tempo e a Biblioteca não reproduzem texto bíblico literal.

## 6. Item relacionado, fora dos trechos marcados

`src/data/library/characters.ts:67` (ficha de Enoque) diz: "Gênesis diz que andou com Deus e **não se viu mais**". É um resumo, não uma citação. Mesmo assim, atribui a Gênesis a redação moderna. Recomenda-se "e não estava mais", para manter coerência com a correção do item #10.

## 7. Aguardando autorização

Nenhuma alteração foi aplicada. Se autorizado, a correção mexeria **apenas no texto** dos 22 itens das seções 3 e 4 e no item da seção 6, e:
- não mexeria em IDs, ordem das perguntas, progressão, recompensas, saves, visual ou arquitetura;
- não mexeria nos 64 livros em preparação.

Pontos que exigem decisão do proprietário:

1. **Êxodo 3:14 e `mo-07`:**
   - confirmar a adoção de "SEREI O QUE SEREI";
   - aprovar as novas alternativas erradas de `mo-07`. A instrução proíbe criar perguntas novas, então só as alternativas seriam trocadas.
2. Aplicar ou não as sugestões opcionais de referência do Anexo B.
3. Conferir os 9 trechos da seção 3 no fac-símile da edição de 1911 antes da publicação.
4. Depois da correção, a marcação "Em revisão contra a fonte" (`src/data/story/index.ts:36`, `src/pages/About.tsx:57`, `src/data/questions/geral.ts:6`) poderá ser retirada ou mantida. Essa decisão também é do proprietário.
## Anexo A — As 37 passagens do Modo História

| # | Fase | Referência | Texto atual (jogo) | Texto conferido (ARC 1911) | Situação |
|---|---|---|---|---|---|
| 1 | `gn-criacao` | Gênesis 1:1 | No princípio, criou Deus os céus e a terra. | No principio creou Deus os céus e a terra. | APROVADO |
| 2 | `gn-criacao` | Gênesis 1:3 | E disse Deus: Haja luz. E houve luz. | E disse Deus: Haja luz: e houve luz. | APROVADO |
| 3 | `gn-criacao` | Gênesis 1:31 | E viu Deus tudo quanto tinha feito, e eis que era muito bom. | E viu Deus tudo quanto tinha feito, e eis que era muito bom: e foi a tarde, e a manhã, o dia sexto. | APROVADO |
| 4 | `gn-homem-mulher` | Gênesis 1:27 | E criou Deus o homem à sua imagem; à imagem de Deus o criou; macho e fêmea os criou. | E creou Deus o homem á sua imagem: á imagem de Deus o creou: macho e femea os creou. | APROVADO |
| 5 | `gn-homem-mulher` | Gênesis 2:7 | E formou o Senhor Deus o homem do pó da terra e soprou em seus narizes o fôlego da vida; e o homem foi feito alma vivente. | E formou o Senhor Deus o homem do pó da terra, e soprou em seus narizes o folego da vida: e o homem foi feito alma vivente. | APROVADO |
| 6 | `gn-homem-mulher` | Gênesis 2:18 | Não é bom que o homem esteja só; far-lhe-ei uma adjutora que esteja como diante dele. | E disse o Senhor Deus: Não é bom que o homem esteja só: far-lhe-hei uma ajudadora que esteja como diante d’elle. | CORREÇÃO NECESSÁRIA (ver seção 3) |
| 7 | `gn-eden` | Gênesis 2:15 | E tomou o Senhor Deus o homem e o pôs no jardim do Éden para o lavrar e o guardar. | E tomou o Senhor Deus o homem, e o poz no jardim do Eden para o lavrar e o guardar. | APROVADO |
| 8 | `gn-queda` | Gênesis 3:15 | E porei inimizade entre ti e a mulher e entre a tua semente e a sua semente; esta te ferirá a cabeça, e tu lhe ferirás o calcanhar. | E porei inimizade entre ti e a mulher, e entre a tua semente e a sua semente: esta te ferirá a cabeça, e tu lhe ferirás o calcanhar. | APROVADO |
| 9 | `gn-caim-abel` | Gênesis 4:9 | E disse o Senhor a Caim: Onde está Abel, teu irmão? E ele disse: Não sei; sou eu guardador do meu irmão? | E disse o Senhor a Caim: Onde está Abel, teu irmão? E elle disse: Não sei: sou eu guardador do meu irmão? | APROVADO |
| 10 | `gn-corrupcao` | Gênesis 5:24 | E andou Enoque com Deus; e não se viu mais, porquanto Deus para si o tomou. | E andou Enoch com Deus; e não estava mais; porquanto Deus para si o tomou. | CORREÇÃO NECESSÁRIA (ver seção 3) |
| 11 | `gn-corrupcao` | Gênesis 6:8 | Noé, porém, achou graça aos olhos do Senhor. | Noé porém achou graça aos olhos do Senhor. | APROVADO |
| 12 | `gn-noe` | Gênesis 6:9 | Noé era varão justo e reto em suas gerações; Noé andava com Deus. | Estas são as gerações de Noé: Noé era varão justo e recto em suas gerações: Noé andava com Deus. | APROVADO |
| 13 | `gn-arca` | Gênesis 6:22 | Assim fez Noé; conforme a tudo o que Deus lhe mandou, assim o fez. | Assim fez Noé: conforme a tudo o que Deus lhe mandou, assim o fez. | APROVADO |
| 14 | `gn-diluvio` | Gênesis 7:12 | E houve chuva sobre a terra quarenta dias e quarenta noites. | E houve chuva sobre a terra quarenta dias e quarenta noites. | APROVADO |
| 15 | `gn-alianca-noe` | Gênesis 9:13 | O meu arco tenho posto na nuvem; este será por sinal do concerto entre mim e a terra. | O meu arco tenho posto na nuvem: este será por signal do concerto entre mim e a terra. | APROVADO |
| 16 | `gn-babel` | Gênesis 11:4 | Eia, edifiquemos nós uma cidade e uma torre cujo cume toque nos céus. | E disseram: Eia, edifiquemos nós uma cidade e uma torre cujo cume toque nos céus, e façamo-nos um nome, para que não sejamos espalhados sobre a face de toda a terra. | APROVADO |
| 17 | `gn-babel` | Gênesis 11:9 | Por isso, se chamou o seu nome Babel, porquanto ali confundiu o Senhor a língua de toda a terra. | Por isso se chamou o seu nome Babel, porquanto ali confundiu o Senhor a lingua de toda a terra, e d’ali os espalhou o Senhor sobre a face de toda a terra. | APROVADO |
| 18 | `gn-chamado-abraao` | Gênesis 12:1 | Ora, o Senhor disse a Abrão: Sai-te da tua terra, e da tua parentela, e da casa de teu pai, para a terra que eu te mostrarei. | Ora o Senhor disse a Abrão: Sae-te da tua terra, e da tua parentela, e da casa de teu pae, para a terra que eu te mostrarei. | APROVADO |
| 19 | `gn-abraao-lo` | Gênesis 13:8 | Ora, não haja contenda entre mim e ti e entre os meus pastores e os teus pastores, porque irmãos somos. | E disse Abrão a Lot: Ora não haja contenda entre mim e ti, e entre os meus pastores e os teus pastores, porque irmãos varões somos. | CORREÇÃO NECESSÁRIA (ver seção 3) |
| 20 | `gn-promessa` | Gênesis 15:5 | Olha, agora, para os céus e conta as estrelas, se as podes contar. | Então o levou fóra, e disse: Olha agora para os céus, e conta as estrellas, se as podes contar. E disse-lhe: Assim será a tua semente. | APROVADO |
| 21 | `gn-promessa` | Gênesis 15:6 | E creu ele no Senhor, e foi-lhe imputado isto por justiça. | E creu elle no Senhor, e imputou-lhe isto por justiça. | CORREÇÃO NECESSÁRIA (ver seção 3) |
| 22 | `gn-isaque` | Gênesis 18:14 | Haveria coisa alguma difícil ao Senhor? | Haveria coisa alguma difficil ao SENHOR? Ao tempo determinado tornarei a ti por este tempo da vida, e Sarah terá um filho. | APROVADO |
| 23 | `gn-isaque` | Gênesis 22:8 | Deus proverá para si o cordeiro para o holocausto, meu filho. | E disse Abrahão: Deus proverá para si o cordeiro para o holocausto, meu filho. Assim caminharam ambos juntos. | APROVADO |
| 24 | `gn-jaco-esau` | Gênesis 28:12 | E sonhou: e eis uma escada posta na terra, cujo topo tocava nos céus; e eis que os anjos de Deus subiam e desciam por ela. | E sonhou: e eis uma escada era posta na terra, cujo topo tocava nos céus: e eis que os anjos de Deus subiam e desciam por ella; | CORREÇÃO NECESSÁRIA (ver seção 3) |
| 25 | `gn-jaco-familia` | Gênesis 32:28 | Não se chamará mais o teu nome Jacó, mas Israel. | Então disse: Não se chamará mais o teu nome Jacob, mas Israel: pois como principe luctaste com Deus, e com os homens, e prevaleceste. | APROVADO |
| 26 | `gn-jose-sonhos` | Gênesis 37:3 | E Israel amava a José mais do que a todos os seus filhos, porque era filho da sua velhice; e fez-lhe uma túnica de várias cores. | E Israel amava a José mais do que a todos os seus filhos, porque era filho da sua velhice; e fez-lhe uma tunica de varias côres. | APROVADO |
| 27 | `gn-jose-egito` | Gênesis 39:2 | E o Senhor estava com José, e foi varão próspero. | E o Senhor estava com José, e foi varão prospero; e estava na casa de seu senhor egypcio. | APROVADO |
| 28 | `gn-jose-egito` | Gênesis 41:16 | Isso não está em mim; Deus dará resposta de paz a Faraó. | E respondeu José a Pharaó, dizendo: Sem mim é isso: Deus responderá paz a Pharaó. | CORREÇÃO NECESSÁRIA (ver seção 3) |
| 29 | `gn-jose-perdao` | Gênesis 45:4 | Eu sou José, vosso irmão, a quem vendestes para o Egito. | E disse José a seus irmãos: Peço-vos, chegae-vos a mim. E chegaram-se; então disse elle: Eu sou José, vosso irmão, a quem vendestes para o Egypto. | APROVADO |
| 30 | `gn-jose-perdao` | Gênesis 50:20 | Vós bem intentastes mal contra mim, porém Deus o tornou em bem. | Vós bem intentastes mal contra mim, porém Deus o intentou para bem, para fazer como está n’este dia, para conservar em vida a um povo grande: | CORREÇÃO NECESSÁRIA (ver seção 3) |
| 31 | `ex-salvo` | Êxodo 2:10 | E chamou o seu nome Moisés e disse: Porque das águas o tenho tirado. | E, sendo o menino já grande, ella o trouxe á filha de Pharaó, a qual o adoptou; e chamou o seu nome Moysés, e disse: Porque das aguas o tenho tirado. | APROVADO |
| 32 | `ex-sarca` | Êxodo 3:5 | Tira os teus sapatos de teus pés; porque o lugar em que tu estás é terra santa. | E disse: Não te chegues para cá: tira os teus sapatos de teus pés; porque o logar em que tu estás é terra sancta. | APROVADO |
| 33 | `ex-sarca` | Êxodo 3:14 | E disse Deus a Moisés: EU SOU O QUE SOU. | E disse Deus a Moysés: SEREI O QUE SEREI. Disse mais: Assim dirás aos filhos d’Israel: SEREI me enviou a vós. | CORREÇÃO NECESSÁRIA (ver seção 3) |
| 34 | `ex-pragas` | Êxodo 5:1 | Assim diz o Senhor, Deus de Israel: Deixa ir o meu povo. | E depois foram Moysés e Aarão, e disseram a Pharaó: Assim diz o Senhor Deus d’Israel: Deixa ir o meu povo, para que me celebre uma festa no deserto. | APROVADO |
| 35 | `ex-pragas` | Êxodo 12:13 | Vendo eu sangue, passarei por cima de vós. | E aquelle sangue vos será por signal nas casas em que estiverdes; vendo eu sangue, passarei por cima de vós, e não haverá entre vós praga de mortandade, quando eu ferir a terra do Egypto. | APROVADO |
| 36 | `ex-mar-sinai` | Êxodo 14:14 | O Senhor pelejará por vós, e vós vos calareis. | O Senhor pelejará por vós, e vos calareis. | CORREÇÃO NECESSÁRIA (ver seção 3) |
| 37 | `ex-mar-sinai` | Êxodo 20:3 | Não terás outros deuses diante de mim. | Não terás outros deuses diante de mim. | APROVADO |

## Anexo B — As 197 perguntas

Cada pergunta foi lida junto com os versículos da sua referência na ARC 1911. "APROVADO" significa: a resposta marcada como certa é sustentada pela referência, as alternativas erradas são de fato erradas, a explicação não contradiz o texto e não há citação literal divergente.

| ID | Tipo | Referência | Pergunta (resumo) | Situação | Observação |
|---|---|---|---|---|---|
| `cr-01` | book | Gênesis 1:1 | Qual livro abre a Bíblia com o relato da criação? | APROVADO | — |
| `cr-02` | complete | Gênesis 1:1 | No princípio, criou Deus os céus e a ____. | APROVADO | — |
| `cr-03` | truefalse | Gênesis 1:3–5 | Segundo Gênesis 1, a luz foi criada no primeiro dia. | APROVADO | — |
| `cr-04` | multiple | Gênesis 1:5 | A que Deus deu o nome de "Dia"? | APROVADO | — |
| `cr-05` | book | João 1:1 | Em qual livro está escrito "No princípio era o Verbo"? | APROVADO | — |
| `cr-06` | multiple | Gênesis 1:14–19 | Em qual dia foram feitos o sol, a lua e as estrelas? | APROVADO | — |
| `cr-07` | order | Gênesis 1:3–31 | Organize o que foi criado na ordem apresentada em Gênesis 1. | APROVADO | — |
| `cr-08` | truefalse | Gênesis 1:24–31 | Os animais terrestres foram criados no mesmo dia que o ser humano. | APROVADO | — |
| `cr-09` | complete | Gênesis 1:31 | E viu Deus tudo quanto tinha feito, e eis que era muito ____. | APROVADO | Explicação diz "muito boa" (concordando com "criação"); o texto diz "muito bom". Paráfrase aceitável. |
| `cr-10` | multiple | Gênesis 2:2–3 | O que Deus fez no sétimo dia? | APROVADO | — |
| `cr-11` | memory | Gênesis 1:3–19 | Associe cada dia ao que foi criado nele. | APROVADO | — |
| `cr-12` | multiple | Gênesis 2:7 | Do que o primeiro homem foi formado? | APROVADO | Explicação usa "narinas"; 1911: "narizes". Paráfrase, não é citação. |
| `cr-13` | whoami | Gênesis 2:7, 19–20 | Quem sou eu? → Adão | APROVADO | — |
| `cr-14` | truefalse | Gênesis 2:19–22 | Segundo Gênesis 2, a mulher foi formada antes de Adão dar nome aos animais. | APROVADO | — |
| `cr-15` | multiple | Gênesis 2:10–14 | Qual destes rios é citado em ligação com o Éden? | APROVADO | Usa nomes modernos dos rios; aceitável. |
| `cr-16` | complete | Gênesis 1:27 | E criou Deus o homem à sua ____; à imagem de Deus o criou. | APROVADO | — |
| `cr-17` | multiple | Gênesis 2:15 | Com que propósito o homem foi colocado no jardim do Éden? | APROVADO | — |
| `cr-18` | multiple | Gênesis 2:16–17 | De qual árvore Deus ordenou que o homem não comesse? | APROVADO | — |
| `cr-19` | truefalse | Gênesis 3:1 | A serpente é descrita como o mais astuto dos animais do campo. | APROVADO | — |
| `cr-20` | whoami | Gênesis 2:22; 3:20 | Quem sou eu? → Eva | APROVADO | — |
| `cr-21` | order | Gênesis 3:1–24 | Organize os acontecimentos de Gênesis 3. | APROVADO | — |
| `cr-22` | multiple | Gênesis 3:24 | O que passou a guardar o caminho da árvore da vida? | APROVADO | — |
| `cr-23` | book | 1 Coríntios 15:22 | Em qual carta Paulo escreve que "assim como todos morrem em Adão, assim também todos serão vivificados em C… | APROVADO | — |
| `hm-01` | complete | Gênesis 2:18 | Não é bom que o homem esteja ____; far-lhe-ei uma adjutora que esteja como diante dele. | CORREÇÃO NECESSÁRIA (ver seção 4) | — |
| `hm-02` | truefalse | Gênesis 2:7 | Segundo Gênesis 2, depois de formar o homem do pó da terra, Deus soprou nele o fôlego da vida. | APROVADO | — |
| `hm-03` | multiple | Gênesis 1:29 | Em Gênesis 1, o que Deus deu aos seres humanos como mantimento? | APROVADO | — |
| `ed-01` | multiple | Gênesis 2:8 | Em que direção o jardim foi plantado, no Éden? | APROVADO | — |
| `ed-02` | complete | Gênesis 2:9 | E o Senhor Deus fez brotar da terra toda árvore agradável à vista e boa para comida, e a árvore da ____ no … | CORREÇÃO NECESSÁRIA (ver seção 4) | — |
| `ed-04` | truefalse | Gênesis 2:10 | Segundo Gênesis 2, um rio saía do Éden para regar o jardim. | APROVADO | — |
| `ed-03` | multiple | Gênesis 2:10–14 | Em quantos braços se dividia o rio que regava o jardim? | APROVADO | — |
| `ca-01` | multiple | Gênesis 4:2 | Qual era a ocupação de Abel? | APROVADO | — |
| `ca-02` | multiple | Gênesis 4:2–3 | Qual era a ocupação de Caim? | APROVADO | — |
| `ca-03` | complete | Gênesis 4:9 | Não sei; sou eu ____ do meu irmão? | APROVADO | — |
| `ca-04` | truefalse | Gênesis 4:15 | O Senhor pôs um sinal em Caim para que ninguém que o encontrasse o matasse. | APROVADO | — |
| `ca-05` | whoami | Gênesis 4:25 | Quem sou eu? → Sete | APROVADO | — |
| `ca-06` | order | Gênesis 4:3–25 | Organize os acontecimentos de Gênesis 4. | APROVADO | — |
| `co-01` | whoami | Gênesis 5:21–24 | Quem sou eu? → Enoque | APROVADO | Pista "Não fui mais visto" ecoa a redação moderna de Gn 5:24 (1911: "não estava mais"). Paráfrase; ajuste opcional junto com a correção do item #10. |
| `co-02` | multiple | Gênesis 5:27 | Segundo a genealogia de Gênesis 5, quem viveu mais anos? | APROVADO | — |
| `co-03` | multiple | Gênesis 6:3 | Quantos anos Gênesis 6:3 diz que seriam os dias do homem? | APROVADO | — |
| `co-04` | multiple | Gênesis 5:28–29 | Quem foi o pai de Noé? | APROVADO | — |
| `co-05` | complete | Gênesis 5:24 | E andou Enoque com ____; e não se viu mais, porquanto Deus para si o tomou. | CORREÇÃO NECESSÁRIA (ver seção 4) | — |
| `ba-01` | multiple | Gênesis 11:1 | Como era a linguagem de toda a terra antes de Babel? | APROVADO | — |
| `ba-02` | multiple | Gênesis 11:2 | Em que terra os construtores de Babel se estabeleceram? | APROVADO | — |
| `ba-03` | multiple | Gênesis 11:3 | Que materiais foram usados na construção? | APROVADO | — |
| `ba-04` | truefalse | Gênesis 11:8 | Depois que as línguas foram confundidas, os homens terminaram de construir a cidade. | APROVADO | — |
| `ba-05` | complete | Gênesis 11:4 | Eia, edifiquemos nós uma cidade e uma ____ cujo cume toque nos céus. | APROVADO | — |
| `ba-06` | order | Gênesis 11:1–9 | Organize os acontecimentos de Babel. | APROVADO | — |
| `je-01` | whoami | Gênesis 25:25–34 | Quem sou eu? → Esaú | APROVADO | — |
| `je-02` | multiple | Gênesis 25:20–26 | Quem eram os pais de Jacó e Esaú? | APROVADO | — |
| `je-03` | truefalse | Gênesis 25:26 | Jacó nasceu segurando o calcanhar de Esaú. | APROVADO | — |
| `je-04` | complete | Gênesis 28:12 | E sonhou: e eis uma ____ posta na terra, cujo topo tocava nos céus. | CORREÇÃO NECESSÁRIA (ver seção 4) | — |
| `je-05` | multiple | Gênesis 28:19 | Que nome Jacó deu ao lugar onde sonhou com a escada? | APROVADO | — |
| `je-06` | multiple | Gênesis 32:28 | Que novo nome Jacó recebeu depois de lutar até o romper da alva? | APROVADO | — |
| `je-07` | order | Gênesis 25–33 | Organize os acontecimentos da vida de Jacó. | APROVADO | — |
| `je-08` | memory | Gênesis 25:27; 29:10, 16 | Associe cada personagem à sua descrição. | APROVADO | Rebeca como "mãe dos gêmeos" não está nos versículos citados (Gn 25:21–26). Sugestão: acrescentar Gn 25:24–26. |
| `no-24` | complete | Gênesis 6:9 | Noé era varão justo e reto em suas gerações; Noé andava com ____. | APROVADO | — |
| `no-25` | multiple | Gênesis 5:32 | Segundo Gênesis 5, com que idade Noé gerou Sem, Cam e Jafé? | APROVADO | — |
| `img-01` | multiple | Gênesis 11:1–9 | Esta pintura de Pieter Bruegel (1563) retrata qual relato de Gênesis? | APROVADO | — |
| `img-03` | multiple | Gênesis 7:17–20 | Esta pintura de John Martin (1834) retrata qual acontecimento? | APROVADO | — |
| `ab-23` | multiple | Gênesis 14:14 | Quantos servos nascidos em sua casa Abrão armou para resgatar Ló? | APROVADO | — |
| `ab-24` | truefalse | Gênesis 19:26 | A mulher de Ló olhou para trás e foi convertida numa estátua de sal. | APROVADO | — |
| `ab-25` | multiple | Gênesis 11:27; 12:5 | Qual era o parentesco de Ló com Abrão? | APROVADO | — |
| `ab-26` | multiple | Gênesis 15:13 | Segundo Gênesis 15, por quantos anos a descendência de Abrão seria afligida em terra alheia? | APROVADO | — |
| `ab-27` | whoami | Gênesis 16:1, 7, 15 | Quem sou eu? → Agar | APROVADO | A fuga de Agar está em Gn 16:6, fora da referência. Sugestão: "Gênesis 16:1, 6–7, 15". |
| `je-09` | truefalse | Gênesis 27:5–17 | Rebeca ajudou Jacó a receber a bênção de Isaque no lugar de Esaú. | APROVADO | — |
| `img-02` | multiple | Gênesis 28:12 | Esta obra de James Tissot retrata qual momento da vida de Jacó? | APROVADO | — |
| `je-10` | multiple | Gênesis 29:20 | Quantos anos Jacó serviu a Labão por Raquel antes do casamento? | APROVADO | — |
| `je-11` | truefalse | Gênesis 29:23–27 | Na noite do casamento, Labão deu Lia a Jacó em lugar de Raquel. | APROVADO | — |
| `je-12` | multiple | Gênesis 35:22–26 | Quantos filhos homens Jacó teve? | APROVADO | — |
| `je-13` | whoami | Gênesis 29:18; 35:16–19, 24 | Quem sou eu? → Raquel | APROVADO | — |
| `jo-23` | multiple | Gênesis 37:17 | Onde José finalmente encontrou seus irmãos com os rebanhos? | APROVADO | — |
| `ma-01` | match | Gênesis 4:25; 5:24, 27–29 | Relacione cada personagem ao que Gênesis diz sobre ele. | CORREÇÃO NECESSÁRIA (ver seção 4) | — |
| `ma-02` | match | Gênesis 35:23–24; 42:6; 44:33 | Relacione cada filho de Jacó ao seu papel na história de José. | APROVADO | — |
| `no-01` | whoami | Gênesis 5:28–29; 6:8, 14 | Quem sou eu? → Noé | APROVADO | — |
| `no-02` | complete | Gênesis 6:8 | Noé, porém, achou ____ aos olhos do Senhor. | APROVADO | — |
| `no-03` | multiple | Gênesis 6:10 | Quais eram os nomes dos filhos de Noé? | APROVADO | O texto de 1911 grafa "Cão"; o jogo usa a forma atual "Cam". Atualização de nome próprio, como Jacob → Jacó. |
| `no-04` | truefalse | Gênesis 6:9 | A Bíblia descreve Noé como alguém que andava com Deus. | APROVADO | — |
| `no-05` | multiple | Gênesis 6:11 | Como Gênesis descreve a terra antes do dilúvio? | APROVADO | — |
| `no-06` | multiple | Gênesis 6:14 | De que madeira a arca deveria ser feita? | APROVADO | — |
| `no-07` | multiple | Gênesis 6:16 | Quantos andares a arca deveria ter? | APROVADO | — |
| `no-08` | truefalse | Gênesis 7:2 | Dos animais limpos entrou na arca apenas um casal de cada espécie. | APROVADO | — |
| `no-09` | complete | Gênesis 6:22 | Assim fez Noé; conforme a tudo o que Deus lhe mandou, assim o ____. | APROVADO | — |
| `no-10` | memory | Gênesis 6:15–16 | Associe cada medida da arca ao seu valor. | APROVADO | A conversão do côvado (≈ 45 cm) é informação complementar, não bíblica; está apresentada como estimativa. |
| `no-11` | multiple | Gênesis 6:14 | Com o que a arca foi revestida por dentro e por fora? | APROVADO | — |
| `no-12` | multiple | Gênesis 7:12 | Por quantos dias e noites choveu sobre a terra? | APROVADO | — |
| `no-13` | multiple | Gênesis 7:6 | Qual era a idade de Noé quando as águas do dilúvio vieram sobre a terra? | APROVADO | — |
| `no-14` | multiple | Gênesis 8:4 | Onde a arca repousou quando as águas baixaram? | APROVADO | — |
| `no-15` | order | Gênesis 8:7–12 | Organize as aves que Noé enviou para fora da arca. | APROVADO | — |
| `no-16` | truefalse | Gênesis 8:11 | A pomba voltou à arca trazendo um ramo de figueira. | APROVADO | — |
| `no-17` | whoami | Gênesis 8:7 | Quem sou eu? → O corvo | APROVADO | — |
| `no-18` | multiple | Gênesis 9:13 | Qual foi o sinal da aliança de Deus depois do dilúvio? | APROVADO | — |
| `no-19` | complete | Gênesis 9:13 | O meu ____ tenho posto na nuvem; este será por sinal do concerto entre mim e a terra. | APROVADO | — |
| `no-20` | truefalse | Gênesis 9:9–10 | A aliança depois do dilúvio foi feita apenas com a família de Noé, sem incluir os animais. | APROVADO | — |
| `no-21` | multiple | Gênesis 8:20 | O que Noé fez ao sair da arca? | APROVADO | — |
| `no-22` | book | Mateus 24:37–39 | Em qual destes livros Jesus compara a sua vinda aos "dias de Noé"? | APROVADO | — |
| `no-23` | order | Gênesis 6–9 | Organize os acontecimentos da história de Noé. | APROVADO | — |
| `ab-01` | multiple | Gênesis 11:31 | De qual cidade partiu a família de Abrão? | APROVADO | — |
| `ab-02` | multiple | Gênesis 12:4 | Quantos anos Abrão tinha quando saiu de Harã? | APROVADO | — |
| `ab-03` | complete | Gênesis 12:1 | Sai-te da tua ____, e da tua parentela, e da casa de teu pai, para a terra que eu te mostrarei. | APROVADO | — |
| `ab-04` | truefalse | Gênesis 12:4–5 | Ló, sobrinho de Abrão, foi com ele quando ele saiu de Harã. | APROVADO | — |
| `ab-05` | memory | Gênesis 11:31–12:7 | Associe cada lugar ao seu papel na jornada de Abrão. | APROVADO | — |
| `ab-06` | multiple | Gênesis 13:10–12 | Que região Ló escolheu para habitar? | APROVADO | — |
| `ab-07` | whoami | Gênesis 14:18–20 | Quem sou eu? → Melquisedeque | APROVADO | — |
| `ab-08` | complete | Gênesis 15:6 | E creu ele no Senhor, e foi-lhe imputado isto por ____. | CORREÇÃO NECESSÁRIA (ver seção 4) | — |
| `ab-09` | truefalse | Gênesis 15:5 | Deus convidou Abrão a contar as estrelas para mostrar como seria a sua descendência. | APROVADO | — |
| `ab-10` | book | Romanos 4:3 | Em qual destas cartas Paulo cita que Abraão creu em Deus e isso lhe foi imputado como justiça? | APROVADO | — |
| `ab-11` | multiple | Gênesis 13:18 | Abrão passou a habitar junto aos carvalhais de Manre, perto de qual cidade? | APROVADO | — |
| `ab-12` | multiple | Gênesis 17:5 | Qual foi o novo nome dado a Abrão? | APROVADO | — |
| `ab-13` | whoami | Gênesis 17:15; 18:12 | Quem sou eu? → Sara | APROVADO | — |
| `ab-14` | multiple | Gênesis 21:5 | Quantos anos Abraão tinha quando Isaque nasceu? | APROVADO | — |
| `ab-15` | complete | Gênesis 18:14 | Haveria coisa alguma ____ ao Senhor? | APROVADO | — |
| `ab-16` | truefalse | Gênesis 16:15 | Ismael era filho de Abrão com Agar. | APROVADO | — |
| `ab-17` | multiple | Gênesis 18:1–2 | Onde Abraão recebeu a visita dos três homens? | APROVADO | — |
| `ab-18` | multiple | Gênesis 22:2 | Para qual terra Abraão foi enviado com Isaque? | APROVADO | — |
| `ab-19` | truefalse | Gênesis 22:6 | Isaque carregou a lenha do holocausto na subida do monte. | APROVADO | — |
| `ab-20` | multiple | Gênesis 22:13 | O que Abraão encontrou preso pelos chifres em um mato? | APROVADO | — |
| `ab-21` | order | Gênesis 11:31–22:19 | Organize os acontecimentos da vida de Abraão. | APROVADO | — |
| `ab-22` | complete | Gênesis 22:8 | Deus proverá para si o ____ para o holocausto, meu filho. | APROVADO | — |
| `jo-01` | multiple | Gênesis 37:2–3 | Quem era o pai de José? | APROVADO | Explicação cita Raquel como mãe, o que não está em Gn 37:2–3 (ver Gn 30:22–24). Sugestão: acrescentar Gn 30:24. |
| `jo-02` | complete | Gênesis 37:3 | E Israel amava a José mais do que a todos os seus filhos, porque era filho da sua velhice; e fez-lhe uma __… | APROVADO | — |
| `jo-03` | truefalse | Gênesis 37:28 | José foi vendido aos mercadores por vinte moedas de prata. | APROVADO | Em Gn 37:28 o sujeito de "venderam" é ambíguo no texto; a explicação ("os irmãos venderam") é sustentada por Gn 37:27 e 45:4. |
| `jo-04` | whoami | Gênesis 37:21–22 | Quem sou eu? → Rúben | APROVADO | Rúben como primogênito está em Gn 35:23, fora da referência. Sugestão: acrescentar Gn 35:23. |
| `jo-05` | multiple | Gênesis 37:7 | No primeiro sonho de José, o que se inclinava diante do seu feixe? | APROVADO | — |
| `jo-06` | multiple | Gênesis 39:1 | Na casa de quem José serviu ao chegar ao Egito? | APROVADO | — |
| `jo-07` | complete | Gênesis 39:2 | E o Senhor estava com José, e foi varão ____. | APROVADO | — |
| `jo-08` | truefalse | Gênesis 40:23; 41:1, 9 | O copeiro lembrou-se de José logo que foi restaurado ao seu cargo. | APROVADO | — |
| `jo-09` | memory | Gênesis 39:1; 40:20–22 | Associe cada personagem ao que aconteceu com ele. | APROVADO | — |
| `jo-10` | multiple | Gênesis 40:12–13 | Segundo José, o que significavam os três ramos no sonho do copeiro? | APROVADO | — |
| `jo-11` | multiple | Gênesis 41:29–30 | O que os sonhos do Faraó anunciavam? | APROVADO | — |
| `jo-12` | complete | Gênesis 41:16 | Isso não está em mim; Deus dará resposta de ____ a Faraó. | CORREÇÃO NECESSÁRIA (ver seção 4) | — |
| `jo-13` | multiple | Gênesis 41:46 | Que idade José tinha quando se apresentou diante do Faraó? | APROVADO | — |
| `jo-14` | truefalse | Gênesis 41:50–52 | Os filhos de José nascidos no Egito chamavam-se Manassés e Efraim. | APROVADO | — |
| `jo-15` | order | Gênesis 37–41 | Organize a trajetória de José até o governo do Egito. | APROVADO | — |
| `jo-16` | book | Atos 7:9–14 | Em qual livro do Novo Testamento Estêvão resume a história de José em seu discurso? | APROVADO | — |
| `jo-17` | whoami | Gênesis 35:18; 44:12 | Quem sou eu? → Benjamim | APROVADO | — |
| `jo-18` | multiple | Gênesis 42:1–3 | Por que os irmãos de José desceram ao Egito? | APROVADO | — |
| `jo-19` | complete | Gênesis 50:20 | Vós bem intentastes mal contra mim, porém Deus o tornou em ____. | CORREÇÃO NECESSÁRIA (ver seção 4) | — |
| `jo-20` | truefalse | Gênesis 47:6 | A família de Jacó foi habitar na terra de Gósen, no Egito. | APROVADO | — |
| `jo-21` | whoami | Gênesis 29:35; 44:33 | Quem sou eu? → Judá | APROVADO | — |
| `jo-22` | multiple | Gênesis 50:26 | Com quantos anos José morreu? | APROVADO | — |
| `mo-01` | multiple | Êxodo 2:3 | Onde a mãe de Moisés colocou o menino? | APROVADO | — |
| `mo-02` | multiple | Êxodo 2:5–6 | Quem encontrou o menino Moisés no rio? | APROVADO | — |
| `mo-03` | complete | Êxodo 2:10 | E chamou o seu nome Moisés e disse: Porque das ____ o tenho tirado. | APROVADO | — |
| `mo-04` | truefalse | Êxodo 1:15–17 | As parteiras Sifrá e Puá obedeceram à ordem do rei de matar os meninos hebreus. | APROVADO | — |
| `mo-05` | multiple | Êxodo 2:15 | Para onde Moisés fugiu quando deixou o Egito? | APROVADO | — |
| `mo-06` | multiple | Êxodo 3:1–2 | Em qual monte Moisés viu a sarça ardente? | APROVADO | — |
| `mo-07` | complete | Êxodo 3:14 | E disse Deus a Moisés: EU SOU O QUE ____. | CORREÇÃO NECESSÁRIA (ver seção 4) | — |
| `mo-08` | truefalse | Êxodo 3:2–3 | A sarça ardia no fogo, mas não se consumia. | APROVADO | — |
| `mo-09` | whoami | Êxodo 4:14–16; 28:1 | Quem sou eu? → Arão | APROVADO | — |
| `mo-10` | whoami | Êxodo 3:1 | Quem sou eu? → Jetro | APROVADO | — |
| `mo-11` | multiple | Êxodo 7:20 | Qual foi a primeira praga do Egito? | APROVADO | Explicação atribui o gesto a Arão; Êx 7:20 não nomeia o sujeito, mas Êx 7:19 sim. Sugestão: "Êxodo 7:19–20". |
| `mo-12` | order | Êxodo 7–10 | Organize estas pragas na ordem em que aconteceram. | APROVADO | — |
| `mo-13` | memory | Êxodo 7:20; 8:6; 10:22; 12:29 | Associe cada praga à sua posição. | APROVADO | — |
| `mo-14` | truefalse | Êxodo 12:8 | Na noite da Páscoa, o pão comido era sem fermento. | APROVADO | — |
| `mo-15` | complete | Êxodo 5:1 | Assim diz o Senhor, Deus de Israel: Deixa ir o meu ____. | APROVADO | — |
| `mo-16` | multiple | Êxodo 12:7, 13 | O que os israelitas puseram nas portas das casas na noite da Páscoa? | APROVADO | — |
| `mo-17` | multiple | Êxodo 13:21 | Como o povo era guiado pelo caminho? | APROVADO | — |
| `mo-18` | complete | Êxodo 14:14 | O Senhor pelejará por vós, e vós vos ____. | CORREÇÃO NECESSÁRIA (ver seção 4) | — |
| `mo-19` | whoami | Êxodo 15:20–21 | Quem sou eu? → Miriã | APROVADO | — |
| `mo-20` | multiple | Êxodo 16:15, 31 | Qual alimento foi dado ao povo no deserto? | APROVADO | — |
| `mo-21` | book | Deuteronômio 5:6–21 | Além de Êxodo 20, em qual livro os Dez Mandamentos são repetidos? | APROVADO | — |
| `mo-22` | truefalse | Êxodo 20:3 | Êxodo 20:3 diz: "Não terás outros deuses diante de mim." | APROVADO | — |
| `mo-23` | order | Êxodo 2–19 | Organize os acontecimentos da vida de Moisés. | APROVADO | — |
| `lv-01` | book | Salmos 23:1 | Em qual livro está escrito: "O Senhor é o meu pastor; nada me faltará"? | APROVADO | — |
| `lv-02` | book | João 3:16 | Em qual livro está escrito: "Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito"? | APROVADO | — |
| `lv-03` | book | Eclesiastes 3:1 | Em qual livro está escrito: "Tudo tem o seu tempo determinado, e há tempo para todo o propósito debaixo do … | CORREÇÃO NECESSÁRIA (ver seção 4) | — |
| `lv-04` | book | Provérbios 1:7 | Em qual livro está escrito: "O temor do Senhor é o princípio da ciência"? | APROVADO | — |
| `lv-05` | book | 1 Coríntios 13:4 | Em qual carta está escrito: "O amor é sofredor, é benigno"? | CORREÇÃO NECESSÁRIA (ver seção 4) | — |
| `lv-06` | book | Hebreus 11:1 | Em qual livro está escrito: "Ora, a fé é o firme fundamento das coisas que se esperam"? | APROVADO | — |
| `lv-07` | book | Apocalipse 3:20 | Em qual livro está escrito: "Eis que estou à porta e bato"? | APROVADO | — |
| `lv-08` | book | Mateus 5:3 | Em qual livro está escrito: "Bem-aventurados os pobres de espírito, porque deles é o Reino dos céus"? | APROVADO | — |
| `lv-09` | book | 1 Samuel 17 | Em qual livro está o relato de Davi vencendo o gigante Golias? | APROVADO | — |
| `lv-10` | book | Daniel 6 | Em qual livro está o relato do homem lançado na cova dos leões? | APROVADO | — |
| `lv-11` | book | Jonas 1:17 | Em qual livro um profeta é engolido por um grande peixe? | APROVADO | A ARC 1911 numera este versículo como Jonas 1:17 (em outras edições é 2:1). Referência correta para a 1911. |
| `lv-12` | book | Atos 9:1–9 | Em qual livro está o relato de Saulo vendo uma luz do céu no caminho para Damasco? | APROVADO | — |
| `lv-13` | book | Atos 2:1–13 | Em qual livro está o relato do dia de Pentecostes, quando os discípulos falaram em outras línguas? | APROVADO | — |
| `lv-14` | book | Neemias 2:17–18; 6:15 | Em qual livro está o relato da reconstrução dos muros de Jerusalém após o exílio? | APROVADO | "Copeiro do rei" vem de Ne 1:11, fora da referência; é informação da explicação, não da pergunta. |
| `lv-15` | book | Rute 1:16 | Em qual livro uma moabita diz à sogra: "o teu povo é o meu povo, o teu Deus é o meu Deus"? | APROVADO | — |
| `lv-16` | book | Josué 6 | Em qual livro está o relato da queda dos muros de Jericó? | APROVADO | — |
| `ge-01` | whoami | 1 Samuel 16:11–13; 17:49–50 | Quem sou eu? → Davi | APROVADO | Belém não aparece em 1 Sm 16:11–13 (aparece em 16:1). Sugestão: acrescentar 1 Sm 16:1. |
| `ge-02` | whoami | Ester 2:7, 17; 7:3 | Quem sou eu? → Ester | APROVADO | — |
| `ge-03` | whoami | Mateus 4:18; 14:29 | Quem sou eu? → Pedro | APROVADO | — |
| `ge-04` | whoami | 1 Reis 3:9; 6:1, 14 | Quem sou eu? → Salomão | APROVADO | "Filho de Davi" não está nos versículos citados (ver 1 Rs 2:12). Sugestão: acrescentar 1 Rs 2:12. |
| `ge-05` | whoami | 1 Reis 17:1–6; 2 Reis 2:11 | Quem sou eu? → Elias | APROVADO | — |
| `ge-06` | multiple | Mateus 2:1; Lucas 2:4–7 | Em que cidade Jesus nasceu? | APROVADO | — |
| `ge-07` | multiple | Lucas 6:13 | Quantos discípulos Jesus escolheu e chamou de apóstolos? | APROVADO | — |
| `ge-08` | truefalse | João 2:1–11 | Jesus transformou água em vinho numa festa de casamento em Caná da Galileia. | APROVADO | — |
| `ge-09` | truefalse | 1 Samuel 10:1; 16:13 | Davi foi o primeiro rei de Israel. | CORREÇÃO NECESSÁRIA (ver seção 4) | — |
| `ge-10` | truefalse | Apocalipse 1:1 | No cânon evangélico, Apocalipse é o último livro da Bíblia. | APROVADO | Pergunta sobre a ordem do cânon; o versículo é ilustrativo. |
| `ge-11` | order | Gênesis 1; 7; 12; Êxodo 12; 2 Samuel 5; 2 Reis 25 | Organize estes acontecimentos na ordem da história bíblica. | APROVADO | — |
| `ge-12` | order | Lucas 2; 3; 6; 23; 24 | Organize os acontecimentos da vida de Jesus segundo Lucas. | APROVADO | — |
| `ge-13` | complete | Salmos 23:1 | O Senhor é o meu ____; nada me faltará. | APROVADO | — |
| `ge-14` | complete | João 3:16 | Porque Deus amou o mundo de tal maneira que deu o seu Filho ____, para que todo aquele que nele crê não per… | APROVADO | — |
| `ge-15` | complete | Mateus 5:9 | Bem-aventurados os ____, porque eles serão chamados filhos de Deus. | APROVADO | — |
| `ge-16` | truefalse | Mateus 1:1 | O Novo Testamento começa com o Evangelho de Mateus. | APROVADO | Pergunta sobre a ordem do cânon; o versículo é ilustrativo. |
| `ge-17` | multiple | Daniel 6:10–16 | Quem foi lançado na cova dos leões por continuar orando a Deus? | APROVADO | — |
| `ge-18` | memory | Gênesis 1:1; Malaquias 4:6; Mateus 1:1; Apocalipse 22:21 | Associe cada posição ao livro correspondente (cânon evangélico). | APROVADO | Pergunta sobre a ordem do cânon; os versículos são ilustrativos. |
