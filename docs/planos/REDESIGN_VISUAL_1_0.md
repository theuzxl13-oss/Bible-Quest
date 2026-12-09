# Redesign visual 1.0 — alteração completa para prévia (com personagem procedural novo)

**Estado:** alteração completa implementada localmente para a prévia `/previa/`, agora com a fase do personagem novo (procedural) descrita abaixo, aguardando a visualização/conferência final do proprietário na prévia do aparelho. Ele aprovou a prévia anterior e pediu o resultado igual à imagem-conceito; isso **não** é aprovação final desta fase. Nada foi publicado no site oficial, enviado aos testadores ou alterado na Play Console. A primeira fatia (base visual + Central) chegou a ir para a prévia; o proprietário achou que parecia a mesma coisa e pediu a alteração toda de uma vez, igual à imagem-conceito da Central.

## Direção aprovada

- Personagens originais com roupa bíblica, no elemento gráfico 3D limpo e expressivo dos conceitos aprovados em 09/12/2026.
- Não copiar identidade, rosto, óculos ou aparelho de nenhuma pessoa real.
- Luz de dia, céu claro, cores vivas, pergaminho claro, madeira tátil, botões grandes e arredondados e leitura imediata.
- As imagens-conceito são referência de direção, **não assets finais**: não entram no jogo como telas nem como personagens, porque não permitem personalização, não têm consistência de animação e exigiriam revisão da declaração de recursos de IA da Play.

## O que a alteração completa fez

1. **Central na composição da referência:** câmera diurna com horizonte no terço superior e personagem em destaque; acampamento procedural detalhado — tenda listrada com mastros/cordas/abertura, fogueira com pedras/troncos/brasas (luz, partículas e fumaça condicionadas à qualidade e à redução de movimento), mesa da Biblioteca com livros/pergaminhos/lamparina, placa do Desafio diário com bilhetes, baú de Recompensas com cintas/fechadura, pinheiros, colinas, montanhas com neve, caminho de terra, grama e flores instanciadas. HUD grande em pergaminho, Missões em pergaminho enrolado, rótulos em plaquinhas de madeira, ações História/Continuar/Quiz grandes e navegação inferior em madeira. O cenário 2D de reserva (sem WebGL) segue a mesma composição.
2. **Personagem novo, 100% procedural (fonte principal):** o personagem 3D não vem mais de modelo GLB — `montar()` sempre usa `buildCharacter` procedural (qualidades alta/leve) e `modeloEmUso = 'procedural'` (`src/character3d/runtime.ts`, `rig.ts`, `anatomy.ts`, `clothing.ts`, `hair.ts`, `accessories.ts`, `textures.ts`, `stage.ts`, `acampamento.ts`). Cabeça grande (~32% da altura), olhos grandes com brilho/cílios, bochechas, cabelo volumoso e tranças duplas no estilo `tranca`, túnica com bordado dourado, colete curto, faixa vinho/dourada, botas chunky e bolsa transversal quando equipada. O colete some quando há manto equipado e a faixa some com lenço, louros ou capuz. Personalização completa preservada (bases, pele, rosto, cabelo/barba, itens equipados, tingimentos e cores livres — incluindo olhos e expressão), animações, piscar, expressões e recolorir ao vivo. Custo aproximado: ~80–91 mil triângulos na qualidade alta e ~36–42 mil na leve.
3. **2D e telas no mesmo personagem:** `Character2D` chibi consistente com o 3D novo, retrato do HUD maior e criação, guarda-roupa, mapas, recompensas, perfil, conquistas e quiz emoldurados e contidos (`Character2D.tsx`, `hud.css`, `global.css`, `Dashboard.tsx`, `CharacterBase.tsx`).
4. **Jogo todo no mesmo sistema:** boas-vindas, identificação, criação e guarda-roupa; mapas de História e Quiz (cenário, medalhões, janela da fase); fase, cena, perguntas, resultado e recompensas; Biblioteca, Perfil, Conquistas, Diário, Estatísticas, Ranking, Revisão, configurações e telas de apoio — pergaminho/madeira tátil, História verde, Quiz azul, Continuar laranja, botões grandes com apoio inferior.
5. **Preservado:** conteúdo bíblico, regras, progresso, ids/armazenamento, rotas/destinos, permissões, offline, foco visível, áreas de toque de pelo menos 44 px, alto contraste (tokens achatados + camada própria por último) e redução de movimento. Nenhum arquivo binário, biblioteca ou textura grande novos: só código, CSS, SVG existente e geometria/materiais procedurais.

## GLB legado e limites restantes

Os quatro GLB antigos (`heroi-feminino`, `heroi-masculino` e versões leves) **não são mais carregados em runtime**: nenhum caminho de código os busca, e o personagem é sempre o procedural acima. Os arquivos, porém, continuam no repositório e são copiados de `public/` para `dist/models/personagem/` a cada build — peso legado que só sai com uma decisão de remoção dos arquivos, fora desta fase. (Registro histórico: os GLB tinham corpo em peça única, olhos pintados na textura e morphs limitados, o que impedia mudar proporções/cabeça/olhos; foi essa limitação que motivou o personagem procedural.)

Limites que restam, honestamente:

- **Acabamento procedural × imagem gerada:** geometria/materiais gerados por código não igualam o acabamento da imagem-conceito (pele, cabelo e tecido de imagem gerada); o alvo é a mesma leitura — cabeça grande, olhos expressivos, tranças, túnica bordada — dentro do que o procedural entrega.
- **Conferência visual final pendente:** falta o proprietário ver esta fase na prévia do aparelho dele e aprovar (ou pedir ajustes); sem isso não há aprovação final, publicação oficial, novo AAB nem retomada dos testadores.
- **Custo da qualidade alta:** ~80–91 mil triângulos só do personagem pedem medição em aparelho modesto antes de congelar o visual; a qualidade leve (~36–42 mil) e o fallback 2D seguem disponíveis.
- Bolsa e botas continuam dependendo dos itens equipados, sem forçar equipamento.

## Riscos de performance e peso

- Geometria procedural leve e reaproveitada (instâncias para árvores/grama/flores); sombras só na qualidade alta; partículas sem aumento. Qualidade gráfica e fallback 2D preservados.
- Os GLB legados (aprox. 1,7–2,7 MB por modelo) seguem copiados para o `dist` via `public/`, embora nunca sejam carregados; removê-los é decisão separada e reduziria download/peso do pacote.
- Texturas grandes e muitos materiais aumentam custo de GPU em aparelhos modestos; preferir cores/materiais reaproveitados e texturas pequenas.
- Medir abertura da Central, fluidez e tamanho do build/AAB em qualidade alta, leve e 2D antes de congelar o visual.

## Validação

- Typecheck verde; suíte completa verde (391 testes aprovados, 2 ignorados, 33 arquivos); `npm run build:previa` verde, com `dist` de 17.523.949 bytes (16,71 MiB) em 111 arquivos e o aviso já conhecido de chunk acima de 700 kB.
- Capturas reais do `dist` já buildado (perfil semeado: Lia, túnica púrpura, tranças, bolsa e botas; qualidade alta), mobile 412×915 e desktop 1440×900, de Central, guarda-roupa, mapa de História, mapa de Quiz, pergunta e Biblioteca, guardadas fora do repositório em `conceitos-visuais/personagem-novo/`, mais a prova extra do canvas da Central sem HUD. Conferência: sem rolagem lateral em nenhuma captura e sem sobreposição/texto cortado além do esperado (reticências no subtítulo de "Continuar" no mobile e conteúdo abaixo da dobra nas telas roláveis). Canvas WebGL2 presente na Central e no guarda-roupa (mobile e desktop) — é o personagem procedural renderizado; mapas, pergunta e Biblioteca não têm canvas (DOM/2D, com o personagem como imagem na pergunta e no mapa de Quiz), portanto não provam iluminação 3D. Aviso de console observado: `THREE.WebGLShadowMap: PCFSoftShadowMap has been removed` (o Three cai para `PCFShadowMap`).
- Aprovação do proprietário no link da prévia antes de publicar no site oficial, gerar novo AAB ou retomar testadores. Depois do visual aprovado e congelado: ícone, destaque e capturas da loja com capturas reais do jogo final.
