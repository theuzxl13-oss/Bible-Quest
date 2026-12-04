# Bible Quest — Validação final dos textos bíblicos contra a ARC 1911

**Data:** 01/12/2026
**Branch:** `claude/bible-quest-android`
**Base:** `docs/relatorios/CORRECOES_EDITORIAIS_ARC1911.md`, seção 7 (9 trechos pendentes de conferência no impresso)
**Natureza:** conferência documental. Nenhum código, pergunta, resposta ou referência foi alterado.

> Este relatório substitui a versão anterior (commit `51b0445`). Aquela versão interrompeu a conferência porque o PDF recebido (Nostrum Editora, 2014) não era a edição de 1911; aquele PDF continua **descartado** como fonte. Esta versão usa as imagens originais da edição de 1911, indicadas pelo proprietário.

## 1. Conclusão

**Os 9 trechos estão APROVADOS** contra as imagens das páginas impressas da *Biblia Sagrada*, Edição Revista e Corrigida, Lisboa, 1911.

- Em todos os trechos, o texto atual do jogo corresponde ao impresso. As diferenças são só as permitidas pela regra do projeto: ortografia atualizada (Enoch → Enoque, elle → ele, d'elle → dele, far-lhe-hei → far-lhe-ei, Pharaó → Faraó, Moysés → Moisés) e pontuação.
- Nenhuma palavra foi trocada, omitida ou acrescentada.
- As perguntas ligadas aos trechos têm respostas que correspondem ao impresso.

**A revisão bíblica da etapa 1 pode ser considerada concluída**, com as ressalvas da seção 6.

## 2. Fonte

| Item | Evidência |
|---|---|
| Acervo | FaithofGod, `https://faithofgod.net/pt/Portuguese/1911/` (páginas `intro.html` e `contents.html`) |
| Folha de rosto | Imagem `https://faithofgod.net/pt/Portuguese/1911/Titulo%20(1).jpg` (recorte em `imagens/validacao-arc1911/00-folha-de-rosto-1911.jpg`) |
| Texto da folha de rosto | "A BIBLIA SAGRADA contendo O VELHO E O NOVO TESTAMENTO traduzida em portuguez por JOÃO FERREIRA D'ALMEIDA, com referencias e algumas alternativas, **EDIÇÃO REVISTA E CORRIGIDA** — Deposito das Escripturas Sagradas, 32 Janellas Verdes 32 — **LISBOA 1911**" |
| Formato das páginas | Digitalizações TIFF (preto e branco, Grupo 4), cerca de 2.500 × 1.950 pixels. Cada imagem mostra duas páginas impressas lado a lado, com o número da página no rodapé |
| Legibilidade | Boa em todos os trechos conferidos: o texto, os números de versículo e as notas de rodapé estão nítidos |
| Transcrição de apoio | Projeto Gutenberg nº 62383, transcrição dessas mesmas imagens. Em 01/12/2026, o site gutenberg.org respondia "Temporarily Down for Maintenance" (HTTP 503). Por isso o apoio foi a cópia derivada do eBook 62383 já usada na auditoria (`palavravivabr/palavraviva` @ `1faa98b`). **A decisão de cada trecho foi tomada pela imagem, não pela transcrição.** |
| Acesso | `faithofgod.net` e `www.gutenberg.org` foram adicionados aos endereços permitidos do ambiente desta sessão, em 01/12/2026, para esta conferência |

### Imagens consultadas

| Trecho | Imagem do acervo (`https://faithofgod.net/pt/Portuguese/1911/…`) | Faixa indicada no acervo | Página impressa |
|---|---|---|---|
| Gn 2:18 | `Genesis/A1911VT%20(2).tif` | 1:25 – 4:3 | **2** |
| Gn 5:24 | `Genesis/A1911VT%20(3).tif` | 4:4 – 6:16 | **5** |
| Gn 13:8 | `Genesis/A1911VT%20(6).tif` | 11:28 – 14:16 | **11** |
| Gn 15:6 | `Genesis/A1911VT%20(7).tif` | 14:17 – 17:15 | **12** |
| Gn 28:12 | `Genesis/A1911VT%20(14).tif` | 27:46 – 29:35 | **26** |
| Gn 41:16 | `Genesis/A1911VT%20(21).tif` | 41:5 – 42:10 | **40** |
| Gn 50:20 | `Genesis/A1911VT%20(26).tif` | 49:24 – 50:26 | **51** |
| Êx 3:14 | `Exodo/A1911VT%20(27).tif` | 1:16 – 3:22 | **53** |
| Êx 14:14 | `Exodo/A1911VT%20(33).tif` | 13:15 – 15:14 | **64** |

Os recortes de cada versículo, tirados dessas imagens, estão em `docs/relatorios/imagens/validacao-arc1911/`.

## 3. Os 9 trechos

No impresso, as palavras em *itálico* são as que o tradutor acrescentou para dar sentido em português. Os números sobrescritos são chamadas de referências e notas de rodapé. O jogo não reproduz itálicos nem chamadas, o que não muda o texto.

### 3.1 Gênesis 2:18 — pág. 2 · **APROVADO**
![Gn 2:18](imagens/validacao-arc1911/01-gn2-18.png)

| | Texto |
|---|---|
| Impresso de 1911 | 18 E disse o Senhor Deus: Não é bom que o homem esteja só: ¹¹ far-lhe-hei uma ajudadora *que* ᵐ *esteja* como diante d'elle. |
| Jogo (`src/data/story/genesis.ts:56`) | Não é bom que o homem esteja só; far-lhe-ei uma ajudadora que esteja como diante dele. |
| Diferenças | Só ortografia (far-lhe-hei → far-lhe-ei, d'elle → dele) e pontuação (: → ;). O jogo começa em "Não é bom", sem a introdução "E disse o Senhor Deus:". |
| Pergunta `hm-01` | "…esteja ____" → **só**. Confere. |

### 3.2 Gênesis 5:24 — pág. 5 · **APROVADO**
![Gn 5:24](imagens/validacao-arc1911/02-gn5-24.png)

| | Texto |
|---|---|
| Impresso de 1911 | 24 E andou Enoch com Deus; e não estava *mais*; ⁶ porquanto Deus *para si* o tomou. |
| Jogo (`genesis.ts:155`) | E andou Enoque com Deus; e não estava mais, porquanto Deus para si o tomou. |
| Diferenças | Ortografia do nome (Enoch → Enoque) e pontuação (; → ,). |
| Perguntas | `co-05` ("andou Enoque com ____" → **Deus**) confere. `ma-01` ("Andou com Deus e não estava mais") e a pista de `co-01` ("Já não estava mais") também conferem. |

### 3.3 Gênesis 13:8 — pág. 11 · **APROVADO**
![Gn 13:8](imagens/validacao-arc1911/03-gn13-8.png)

| | Texto |
|---|---|
| Impresso de 1911 | 8 E disse Abrão a Lot: ² Ora não haja contenda entre mim e ti, e entre os meus pastores e os teus pastores, porque irmãos varões *somos*. |
| Jogo (`genesis.ts:320`) | Ora, não haja contenda entre mim e ti e entre os meus pastores e os teus pastores, porque irmãos varões somos. |
| Diferenças | Só pontuação (vírgulas). O jogo começa em "Ora", sem a introdução. "irmãos varões somos" confere. |

### 3.4 Gênesis 15:6 — pág. 12 · **APROVADO**
![Gn 15:6](imagens/validacao-arc1911/04-gn15-6.png)

| | Texto |
|---|---|
| Impresso de 1911 | 6 E creu elle no Senhor, e ⁱ imputou-lhe ⁶ isto *por* justiça. (nota de rodapé ⁱ: "contou-lha") |
| Jogo (`genesis.ts:344`) | E creu ele no Senhor, e imputou-lhe isto por justiça. |
| Diferenças | Só ortografia (elle → ele). |
| Pergunta `ab-08` | "…imputou-lhe isto por ____" → **justiça**. Confere. |

### 3.5 Gênesis 28:12 — pág. 26 · **APROVADO**
![Gn 28:12](imagens/validacao-arc1911/05-gn28-12.png)

| | Texto |
|---|---|
| Impresso de 1911 | 12 E sonhou: e eis uma escada *era* posta na terra, cujo topo tocava nos céus: e eis que os ⁸ anjos de Deus subiam e desciam por ella; |
| Jogo (`genesis.ts:393`) | E sonhou: e eis uma escada era posta na terra, cujo topo tocava nos céus; e eis que os anjos de Deus subiam e desciam por ela. |
| Diferenças | Ortografia (ella → ela) e pontuação (: → ;, ; → .). "era posta" confere. |
| Pergunta `je-04` | "…eis uma ____ era posta…" → **escada**. Confere. |

### 3.6 Gênesis 41:16 — pág. 40 · **APROVADO**
![Gn 41:16](imagens/validacao-arc1911/06-gn41-16.png)

| | Texto |
|---|---|
| Impresso de 1911 | 16 E respondeu José a Pharaó, dizendo: Sem mim *é isso*: Deus responderá paz a Pharaó. |
| Jogo (`genesis.ts:463`) | Sem mim é isso; Deus responderá paz a Faraó. |
| Diferenças | Ortografia (Pharaó → Faraó) e pontuação (: → ;). O jogo começa em "Sem mim", sem a introdução. |
| Pergunta `jo-12` | "Sem mim é isso; Deus responderá ____ a Faraó" → **paz**. Confere. |

### 3.7 Gênesis 50:20 — pág. 51 · **APROVADO** (trecho parcial)
![Gn 50:20](imagens/validacao-arc1911/07-gn50-20.png)

| | Texto |
|---|---|
| Impresso de 1911 | 20 Vós bem intentastes mal contra mim, *porém* Deus o intentou para bem, para fazer como *está* n'este dia, ⁶ para conservar em vida a um povo grande: |
| Jogo (`genesis.ts:485`) | Vós bem intentastes mal contra mim, porém Deus o intentou para bem. |
| Diferenças | O jogo usa só a primeira parte do versículo, palavra por palavra, e fecha com ponto. |
| Pergunta `jo-19` | "…Deus o intentou para ____" → **bem**. Confere. |

### 3.8 Êxodo 3:14 — pág. 53 · **APROVADO**
![Êx 3:14](imagens/validacao-arc1911/08-ex3-14.png)
![Nota de rodapé de Êx 3:14](imagens/validacao-arc1911/10-ex3-14-nota.png)

| | Texto |
|---|---|
| Impresso de 1911 | 14 E disse Deus a Moysés: ᶠ SEREI O QUE SEREI. Disse mais: Assim dirás aos filhos d'Israel: ⁹ SEREI ᵍ me enviou a vós. |
| Notas de rodapé da mesma página | "ᶠ Eu Sou o que Eu Sou." · "ᵍ Eu Sou." |
| Jogo (`src/data/story/exodo.ts:41`) | E disse Deus a Moisés: SEREI O QUE SEREI. |
| Diferenças | Só ortografia (Moysés → Moisés). O jogo usa a primeira frase do versículo. |
| Pergunta `mo-07` | "E disse Deus a Moisés: SEREI O QUE ____." → **SEREI**. Confere com o texto principal. As alternativas erradas são SOU, ESTOU e FUI. |
| Observação | A própria edição de 1911 traz "Eu Sou o que Eu Sou" como **leitura alternativa na nota de rodapé**, conforme o "com algumas alternativas" da folha de rosto. Isso não muda o resultado: o texto principal é "SEREI O QUE SEREI", e a pergunta pede o versículo. Se quiser, a explicação de `mo-07` pode mencionar essa nota, para quem conhece a forma "EU SOU". É só uma sugestão; nada foi alterado. |

### 3.9 Êxodo 14:14 — pág. 64 · **APROVADO**
![Êx 14:14](imagens/validacao-arc1911/09-ex14-14.png)

| | Texto |
|---|---|
| Impresso de 1911 | 14 O Senhor pelejará ⁸ por vós, e vos calareis. |
| Jogo (`exodo.ts:86`) | O Senhor pelejará por vós, e vos calareis. |
| Diferenças | Nenhuma no texto. |
| Pergunta `mo-18` | "…e vos ____" → **calareis**. Confere. |

## 4. Resumo

| # | Referência | Página impressa | Imagem | Resultado |
|---|---|---|---|---|
| 1 | Gênesis 2:18 | 2 | `Genesis/A1911VT (2).tif` | **APROVADO** |
| 2 | Gênesis 5:24 | 5 | `Genesis/A1911VT (3).tif` | **APROVADO** |
| 3 | Gênesis 13:8 | 11 | `Genesis/A1911VT (6).tif` | **APROVADO** |
| 4 | Gênesis 15:6 | 12 | `Genesis/A1911VT (7).tif` | **APROVADO** |
| 5 | Gênesis 28:12 | 26 | `Genesis/A1911VT (14).tif` | **APROVADO** |
| 6 | Gênesis 41:16 | 40 | `Genesis/A1911VT (21).tif` | **APROVADO** |
| 7 | Gênesis 50:20 | 51 | `Genesis/A1911VT (26).tif` | **APROVADO** |
| 8 | Êxodo 3:14 | 53 | `Exodo/A1911VT (27).tif` | **APROVADO** |
| 9 | Êxodo 14:14 | 64 | `Exodo/A1911VT (33).tif` | **APROVADO** |

Resultado: 9 aprovados, nenhum divergente, nenhum não verificável.

## 5. Perguntas ligadas aos trechos

`hm-01`, `co-05`, `co-01` (pista), `ma-01`, `je-04`, `ab-08`, `jo-12`, `jo-19`, `mo-07` e `mo-18`:
- todas correspondem ao impresso de 1911;
- cada uma tem uma única resposta correta, igual à palavra do impresso;
- as referências estão corretas.

A estrutura dessas perguntas continua protegida pelos testes de `src/test/arc1911.test.ts`.

## 6. Situação da etapa 1 e próximos passos

- **Revisão bíblica:** os 9 trechos que dependiam do impresso estão confirmados. Pelo critério definido na autorização de 29/11/2026, a marcação "Em revisão contra a fonte" **já pode ser retirada**. A retirada **não foi feita**, porque esta etapa proibia mudanças no código. Os locais da marcação são:
  - `src/data/story/index.ts:36`;
  - `src/pages/About.tsx:57`;
  - `src/data/questions/geral.ts:6`;
  - e o teste que exige a marcação, em `src/test/arc1911.test.ts`.

  A retirada depende de autorização do proprietário.
- **Ressalvas:**
  1. Esta conferência no impresso cobriu os **9 trechos pendentes**. Os demais trechos (28 passagens e as citações das perguntas) foram conferidos na auditoria de 29/11 contra duas transcrições do Gutenberg 62383, que foram feitas a partir dessas mesmas imagens, e aprovados. Eles não foram reconferidos um a um nas imagens.
  2. O site gutenberg.org estava em manutenção. A transcrição de apoio foi a cópia derivada do eBook 62383 já usada na auditoria.
- **O PDF da Nostrum Editora (2014)** continua descartado como fonte: é uma revisão moderna da Almeida, não identificada.
