# Bible Quest — Validação final dos textos bíblicos contra a ARC 1911

**Data:** 01/12/2026
**Branch:** `claude/bible-quest-android`
**Base:** `docs/relatorios/CORRECOES_EDITORIAIS_ARC1911.md`, seção 7 (9 trechos pendentes de conferência no fac-símile)
**Natureza:** conferência documental. Nenhum código, pergunta, resposta ou referência foi alterado.

## 1. Conclusão

**A validação foi interrompida no passo 1. O PDF recebido não é a edição de 1911 da Almeida Revista e Corrigida e não serve como fonte primária.**

- Os 9 trechos ficam **NÃO VERIFICÁVEIS**.
- A marcação "Em revisão contra a fonte" continua.
- **A etapa 1 do checklist de lançamento não pode ser considerada concluída.**

## 2. Identificação do PDF recebido

| Item | O que consta no PDF | Evidência |
|---|---|---|
| Arquivo | `biblia.pdf`, 3.047 páginas, 7,9 MB, tamanho carta | Propriedades do arquivo |
| Título interno | "A Bíblia Sagrada - PDFDrive.com" | Metadados do PDF |
| Origem do arquivo | Livro digital (e-book) convertido para PDF pelo programa **calibre 3.42.0** em 29/07/2019. Não é digitalização de livro impresso | Metadados (Creator e Producer) |
| Tradução | "João Ferreira de Almeida - tradução" | Ficha técnica, **pág. 3043** |
| Edição e revisão | "Edição: Gustavo Rocha · Revisão: Gustavo Rocha" | Ficha técnica, pág. 3043 |
| Editora e ano | **Nostrum Editora, 2014**, Salvador (BA) | Ficha técnica, pág. 3043 |
| Base declarada | "Esta edição foi feita a partir de arquivos que se encontram em Domínio Público", citando o Portal Domínio Público e o Wikisource | Ficha técnica, pág. 3043 |
| Menção a "Revista e Corrigida" ou a 1911 | **Nenhuma** em todo o texto. Busca por "Revista e Corrigida", "Corrigida", "1911", "Sociedade Bíblica" e "edição" | Texto completo extraído |
| Legibilidade | Boa. O texto é digital, não digitalizado, e as páginas conferidas renderizam com nitidez (ex.: pág. 156) | Páginas renderizadas |
| Completude | 66 livros, com índice de Gênesis a Apocalipse | Índices, págs. 2–3 e final |

### Por que o PDF não é a ARC 1911

1. **Não identifica a edição.** Diz apenas "João Ferreira de Almeida - tradução". Não indica a revisão (Revista e Corrigida, Atualizada, Corrigida Fiel etc.) nem o ano da tradução. O ano de 2014 é da editora do e-book.
2. **Ortografia moderna**, enquanto a edição de 1911 usa a ortografia da época. Exemplos:
   - Gn 1:1: "NO princípio **criou** Deus", onde a 1911 tem "creou";
   - Êx 3:14: "Moisés", onde a 1911 tem "Moysés".
3. **O texto diverge da redação de 1911** nos próprios trechos a conferir, inclusive com palavras diferentes das duas cópias independentes da transcrição da 1911 (Projeto Gutenberg nº 62383) usadas na auditoria. Exemplos:
   - Gn 2:18: "ajudadora **idônea para ele**";
   - Gn 5:24: "e não **apareceu** mais";
   - Gn 50:20: "para fazer **como se vê** neste dia, para conservar **muita gente com vida**".

   O conjunto dessas redações é compatível com uma revisão moderna da Almeida, provavelmente da família da Almeida Corrigida (como a "Corrigida Fiel"). **Não é possível confirmar qual**, porque o PDF não declara.

Pelo critério definido para esta etapa ("se não for possível confirmar a edição de 1911, interrompa a validação e informe a divergência"), a conferência foi **interrompida**.

## 3. Os 9 trechos

O texto do PDF é registrado abaixo **apenas como evidência da divergência de edição**. Ele **não** foi usado para aprovar nem para corrigir o jogo. As páginas são as do arquivo PDF.

| # | Referência | Texto atual do jogo (ARC 1911, ortografia atualizada) | Texto no PDF recebido | Página do PDF | Resultado |
|---|---|---|---|---|---|
| 1 | Gênesis 2:18 | Não é bom que o homem esteja só; far-lhe-ei uma ajudadora que esteja como diante dele. | E disse o SENHOR Deus: Não é bom que o homem esteja só; far-lhe-ei uma ajudadora idônea para ele. | 10 | **NÃO VERIFICÁVEL** |
| 2 | Gênesis 5:24 | E andou Enoque com Deus; e não estava mais, porquanto Deus para si o tomou. | E andou Enoque com Deus; e não apareceu mais, porquanto Deus para si o tomou. | 18 | **NÃO VERIFICÁVEL** |
| 3 | Gênesis 13:8 | Ora, não haja contenda entre mim e ti e entre os meus pastores e os teus pastores, porque irmãos varões somos. | E disse Abrão a Ló: Ora, não haja contenda entre mim e ti, e entre os meus pastores e os teus pastores, porque somos irmãos. | 34 | **NÃO VERIFICÁVEL** |
| 4 | Gênesis 15:6 | E creu ele no Senhor, e imputou-lhe isto por justiça. | E creu ele no SENHOR, e imputou-lhe isto por justiça. | 38 | **NÃO VERIFICÁVEL** (coincide no texto, mas a fonte não é 1911) |
| 5 | Gênesis 28:12 | E sonhou: e eis uma escada era posta na terra, cujo topo tocava nos céus; e eis que os anjos de Deus subiam e desciam por ela. | E sonhou: e eis uma escada posta na terra, cujo topo tocava nos céus; e eis que os anjos de Deus subiam e desciam por ela; | 79 | **NÃO VERIFICÁVEL** |
| 6 | Gênesis 41:16 | Sem mim é isso; Deus responderá paz a Faraó. | E respondeu José a Faraó, dizendo: Isso não está em mim; Deus dará resposta de paz a Faraó. | 118 | **NÃO VERIFICÁVEL** |
| 7 | Gênesis 50:20 | Vós bem intentastes mal contra mim, porém Deus o intentou para bem. | Vós bem intentastes mal contra mim; porém Deus o intentou para bem, para fazer como se vê neste dia, para conservar muita gente com vida. | 148 | **NÃO VERIFICÁVEL** (o trecho usado no jogo coincide, mas a fonte não é 1911) |
| 8 | Êxodo 3:14 | E disse Deus a Moisés: SEREI O QUE SEREI. | E disse Deus a Moisés: EU SOU O QUE SOU. Disse mais: Assim dirás aos filhos de Israel: EU SOU me enviou a vós. | 156 | **NÃO VERIFICÁVEL** |
| 9 | Êxodo 14:14 | O Senhor pelejará por vós, e vos calareis. | O SENHOR pelejará por vós, e vós vos calareis. | 188 | **NÃO VERIFICÁVEL** |

**Perguntas ligadas aos trechos:** `hm-01`, `co-05`, `je-04`, `ab-08`, `jo-12`, `jo-19`, `mo-07`, `mo-18` e `ma-01`. Elas também ficam **NÃO VERIFICÁVEIS**, porque dependem da mesma conferência. A coerência interna entre pergunta, resposta e referência já foi verificada e testada (`src/test/arc1911.test.ts`). O que falta é só a conferência contra o impresso de 1911.

### Observação importante

Em 6 dos 9 trechos (itens 2, 3, 5, 6, 8 e 9), o PDF traz exatamente a redação que o jogo tinha **antes** da auditoria. Por exemplo:
- "EU SOU O QUE SOU";
- "Isso não está em mim; Deus dará resposta de paz";
- "e vós vos calareis".

Isso reforça o diagnóstico da auditoria: o texto antigo do jogo vinha de uma revisão moderna da Almeida, e não da edição de 1911. **Pelas regras desta etapa, o jogo não deve voltar a essa redação.** O PDF não foi adaptado ao jogo, nem o jogo ao PDF.

**Direitos:** o PDF diz que foi feito "a partir de arquivos em Domínio Público", mas não identifica a revisão. Revisões modernas da Almeida costumam ter direitos protegidos. Por isso, este PDF **não** deve ser usado como fonte de texto do jogo.

## 4. Situação final

| Item | Situação |
|---|---|
| Fonte recebida é ARC 1911? | **Não comprovado.** É uma Almeida em revisão moderna não identificada (Nostrum Editora, 2014) |
| Trechos aprovados | 0 de 9 |
| Trechos divergentes contra a ARC 1911 | Não avaliado: a fonte não é 1911 |
| Trechos não verificáveis | **9 de 9** |
| Marcação "Em revisão contra a fonte" | **Mantida** (`src/data/story/index.ts:36`, `src/pages/About.tsx:57`, `src/data/questions/geral.ts:6`) |
| Etapa 1 do checklist | **Não concluída** |
| Alterações no jogo | Nenhuma |

## 5. Fonte necessária para concluir

Uma das opções abaixo, que mostre a página impressa da edição de 1911:
- **Fac-símile digitalizado da edição de 1911** da "Biblia Sagrada… traduzida por João Ferreira d'Almeida, edição revista e corrigida", em imagens das páginas, com folha de rosto e ano visíveis. Exemplos de acervos: Internet Archive, Google Livros, Biblioteca Nacional e bibliotecas de seminários.
- **As imagens do original usadas pelo Projeto Gutenberg nº 62383**, que os créditos da transcrição atribuem ao site faithofgod.net.
- **Fotos da edição impressa de 1911**: a folha de rosto e as páginas de Gn 2, 5, 13, 15, 28, 41, 50 e Êx 3, 14.

Com qualquer uma delas, a conferência dos 9 trechos é imediata. A identificação da edição sairia da folha de rosto, e cada trecho seria registrado com a página do fac-símile.
