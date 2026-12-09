# Redesign visual 1.0 — alteração completa para prévia

**Estado:** alteração completa implementada localmente para a prévia `/previa/`, aguardando visualização/aprovação do proprietário. Nada foi publicado no site oficial, enviado aos testadores ou alterado na Play Console. A primeira fatia (base visual + Central) chegou a ir para a prévia; o proprietário achou que parecia a mesma coisa e pediu a alteração toda de uma vez, igual à imagem-conceito da Central.

## Direção aprovada

- Personagens originais com roupa bíblica, no elemento gráfico 3D limpo e expressivo dos conceitos aprovados em 09/12/2026.
- Não copiar identidade, rosto, óculos ou aparelho de nenhuma pessoa real.
- Luz de dia, céu claro, cores vivas, pergaminho claro, madeira tátil, botões grandes e arredondados e leitura imediata.
- As imagens-conceito são referência de direção, **não assets finais**: não entram no jogo como telas nem como personagens, porque não permitem personalização, não têm consistência de animação e exigiriam revisão da declaração de recursos de IA da Play.

## O que a alteração completa fez

1. **Central na composição da referência:** câmera diurna com horizonte no terço superior e personagem em destaque; acampamento procedural detalhado — tenda listrada com mastros/cordas/abertura, fogueira com pedras/troncos/brasas (luz, partículas e fumaça condicionadas à qualidade e à redução de movimento), mesa da Biblioteca com livros/pergaminhos/lamparina, placa do Desafio diário com bilhetes, baú de Recompensas com cintas/fechadura, pinheiros, colinas, montanhas com neve, caminho de terra, grama e flores instanciadas. HUD grande em pergaminho, Missões em pergaminho enrolado, rótulos em plaquinhas de madeira, ações História/Continuar/Quiz grandes e navegação inferior em madeira. O cenário 2D de reserva (sem WebGL) segue a mesma composição.
2. **Personagem:** palco com luz dourada, contraluz e enquadramento mais próximo; materiais/cores mais ricos (cabelo, pele, couro, metal, barra bordada com fio dourado); bordado central de videira na túnica via shader; faixa tecida de testa procedural presa ao osso da cabeça; versão 2D refeita no mesmo estilo (olhos grandes, bochechas, tranças, bordado, colete). Personalização, itens, animações e versões leve/2D preservados.
3. **Jogo todo no mesmo sistema:** boas-vindas, identificação, criação e guarda-roupa; mapas de História e Quiz (cenário, medalhões, janela da fase); fase, cena, perguntas, resultado e recompensas; Biblioteca, Perfil, Conquistas, Diário, Estatísticas, Ranking, Revisão, configurações e telas de apoio — pergaminho/madeira tátil, História verde, Quiz azul, Continuar laranja, botões grandes com apoio inferior.
4. **Preservado:** conteúdo bíblico, regras, progresso, ids/armazenamento, rotas/destinos, permissões, offline, foco visível, áreas de toque de pelo menos 44 px, alto contraste (tokens achatados + camada própria por último) e redução de movimento. Nenhum arquivo binário, biblioteca ou textura grande novos: só código, CSS, SVG existente e geometria/materiais procedurais.

## Limites reais do modelo atual (evidência)

Os quatro GLB (`heroi-feminino`, `heroi-masculino` e versões leves) foram inspecionados: 1 skin, animações Idle/Walk/Run/Victory/Greeting/Discovery, corpo inteiro numa única peça (`Pele__Corpo`), olhos/lábios/cílios pintados na textura (sem malha de olhos) e morphs apenas Piscar/Sorriso/Surpresa/Alegria. Não há peça de colete nem de faixa de testa (só `Lenco`, que esconde o cabelo); a faixa foi criada proceduralmente e o colete existe só no 2D. Sem modelo 3D novo não dá para mudar proporções, tamanho da cabeça/olhos, silhueta do rosto nem da túnica — é o que ainda separa o personagem da imagem-conceito. Bolsa e botas continuam dependendo dos itens equipados, sem forçar equipamento.

## Riscos de performance e peso

- Geometria procedural leve e reaproveitada (instâncias para árvores/grama/flores); sombras só na qualidade alta; partículas sem aumento. Qualidade gráfica e fallback 2D preservados.
- Os GLB atuais ficam aproximadamente entre 1,7 MB e 2,7 MB por modelo; trocar modelos sem orçamento pode aumentar download, memória e tempo de abertura.
- Texturas grandes e muitos materiais aumentam custo de GPU em aparelhos modestos; preferir cores/materiais reaproveitados e texturas pequenas.
- Medir abertura da Central, fluidez e tamanho do build/AAB em qualidade alta, leve e 2D antes de congelar o visual.

## Validação

- Typecheck, suíte completa e build de prévia (`npm run build:previa`) verdes.
- Capturas reais mobile e desktop de Central, guarda-roupa, mapas de História e Quiz, pergunta e Biblioteca, conferindo sobreposição, rolagem lateral e texto cortado; capturas sem WebGL caem no cenário 2D e não provam a iluminação 3D.
- Aprovação do proprietário no link da prévia antes de publicar no site oficial, gerar novo AAB ou retomar testadores. Depois do visual aprovado e congelado: ícone, destaque e capturas da loja com capturas reais do jogo final.
