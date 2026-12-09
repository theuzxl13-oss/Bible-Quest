# Redesign visual 1.0 — plano por partes

**Estado:** primeira fatia implementada na branch local `redesign-visual-1-0`, aguardando aprovação do proprietário. Nada foi publicado, enviado aos testadores ou alterado na Play Console.

## Direção aprovada

- Personagens originais com roupa bíblica, no elemento gráfico 3D limpo e expressivo dos conceitos aprovados em 09/12/2026.
- Não copiar identidade, rosto, óculos ou aparelho de nenhuma pessoa real.
- Luz de dia, céu claro, cores vivas, pergaminho claro, madeira tátil, botões grandes e arredondados e leitura imediata.
- As imagens-conceito são referência de direção, **não assets finais**: não entram no jogo como telas nem como personagens, porque não permitem personalização, não têm consistência de animação e exigiriam revisão da declaração de recursos de IA da Play.

## Primeira fatia entregue para aprovação

1. **Sistema visual base:** novos tokens de céu, folha, História, Quiz, pergaminho vivo e madeira viva; sombras táteis; raios maiores em botões, cartões e painéis base; barra de progresso mais quente.
2. **Central do Jogador:** HUD do jogador em pergaminho claro, recursos e configurações em madeira, placa de Missões como pergaminho enrolado, painel de missões mais arredondado, rótulos dos objetos em madeira legível, ações História/Continuar/Quiz maiores e táteis e navegação inferior em madeira com item ativo laranja.
3. **Cena atual, sem trocar o modelo:** céu, névoa, chão e iluminação do acampamento mais claros e vivos; exposição do palco do personagem levemente maior. O personagem 3D atual e todas as personalizações continuam os mesmos.
4. **Preservado:** conteúdo bíblico, regras, progresso, ids, permissões, anúncios/compras/conta, destinos, foco visível, áreas de toque, alto contraste e redução de movimento.

## Ordem recomendada das próximas etapas

| Etapa | Telas/sistemas | Tipo de trabalho | Critério para avançar |
| --- | --- | --- | --- |
| 1 | Base visual + Central | CSS/tokens + iluminação da cena atual | Aprovação visual no celular e no computador |
| 2 | Boas-vindas, criação e guarda-roupa do personagem | CSS/UI + apresentação do modelo atual; avaliar proporções, rosto, cabelo e roupas | Personagem continua personalizável e reconhecível em todas as telas |
| 3 | Mapas de História e Quiz | CSS/SVG/cenários 2D existentes, medalhões, trilhas e cartões | Leitura do caminho e estados sem depender só de cor |
| 4 | Fase, perguntas, resultado e recompensas | CSS/UI, cartões de leitura, feedback e celebração | Texto bíblico legível e foco/teclado preservados |
| 5 | Biblioteca, Perfil, Conquistas, configurações e telas de apoio | CSS/UI por ambiente | Mesmo sistema visual, sem telas antigas destoando |
| 6 | Personagens e acampamento em novo acabamento 3D | Novos modelos/animacões somente se a etapa 2 mostrar necessidade | Orçamento de peso/performance aprovado antes de produzir |
| 7 | Ícone, destaque e capturas da loja | Capturas reais do jogo final; arte da loja separada | Só depois do visual aprovado e congelado |

## O que é CSS/UI e o que exige 3D novo

**CSS/UI e assets existentes:** tokens, HUD, navegação, botões, cartões, painéis, mapas 2D, perguntas, Biblioteca, Perfil, Conquistas, configurações, iluminação, enquadramento e cores dos materiais atuais.

**Exige modelo/asset 3D novo:** mudar proporções do corpo/rosto, cabelos e roupas com silhueta nova, novos personagens-base, animações novas, objetos do acampamento com modelagem diferente e qualquer cena que precise de geometria nova. Isso deve ser feito com modelos próprios/licenciados, mantendo esqueleto, itens do guarda-roupa, expressões e versões leve/alta/2D.

## Riscos de performance e peso

- Os GLB atuais observados ficam aproximadamente entre 1,7 MB e 2,7 MB por modelo; trocar modelos sem orçamento pode aumentar download, memória e tempo de abertura.
- Texturas grandes e muitos materiais aumentam custo de GPU em aparelhos modestos; preferir cores/materiais reaproveitados, texturas pequenas e compressão quando houver asset novo.
- Sombras, partículas e pós-processamento devem continuar condicionados à qualidade gráfica; a primeira fatia não adiciona luzes nem efeitos novos.
- Cada etapa deve medir abertura da Central, fluidez, tamanho do build/AAB e comportamento em qualidade alta, leve e 2D.
- Nenhum asset novo foi adicionado nesta fatia; portanto não há nova origem/licença/peso a declarar.

## Validação de cada etapa

- Typecheck, testes relevantes e suíte completa quando viável; build web.
- Capturas reais em viewport mobile e desktop, conferindo sobreposição, rolagem lateral e texto cortado.
- Teclado/foco, alto contraste, redução de movimento e áreas de toque de pelo menos 44 px.
- Aprovação do proprietário antes de expandir para a etapa seguinte, gerar novo AAB ou retomar testadores.
