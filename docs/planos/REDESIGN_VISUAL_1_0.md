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

## Site público de apresentação (modo `site`)

- Preparado no mesmo código, sem binários novos e sem embutir a imagem-conceito: página pública em pt-BR no visual pergaminho/madeira, hero com o personagem 3D procedural reaproveitado (personagem salvo do perfil ou preset original), botão **Jogar agora** para o fluxo atual do jogo, modos História e Quiz, como funciona/personagem personalizável, galeria com imagens existentes, aviso de Android em breve sem link falso de loja, contato `questbible01@gmail.com`, rodapé Kzann Tech e link para a Política de Privacidade existente.
- Arquitetura: modo Vite separado `site` (`npm run build:site`, constante de compilação `__SITE__`). Só nesse modo a raiz abre a apresentação (fora do layout do jogo, chunk próprio com CSS próprio); a marca no topo do jogo volta à apresentação. Builds padrão, prévia e Android mantêm a entrada atual do jogo e não incluem o chunk/CSS do site. HashRouter, armazenamento, progresso, rotas, ids, conteúdo, foco, alto contraste e redução de movimento preservados.
- Cloudflare Pages: projeto `bible-quest` (`https://bible-quest-8ja.pages.dev/`) aguardando o primeiro deployment. Comando de build: `npm run build:site`; diretório de saída: `dist`. Deployment e aprovação final do proprietário ainda pendentes — nada aqui afirma aprovação final.
- Validação: typecheck verde; suíte completa verde (394 testes aprovados, 2 ignorados, 34 arquivos, incluindo `src/test/site.test.tsx`); builds `build` (17.523.668 bytes, 110 arquivos), `build:previa` (17.523.955 bytes, 111 arquivos), `build:android` (17.489.768 bytes, 113 arquivos) e `build:site` (17.543.550 bytes, 16,73 MiB, 112 arquivos) verdes, com o aviso já conhecido de chunk acima de 700 kB; chunk do site presente só no build `site`. Capturas reais mobile 412×915 e desktop 1440×900 da página inicial e após o clique em **Jogar agora** (destino `#/boas-vindas` sem perfil) guardadas fora do repositório em `conceitos-visuais/site-apresentacao/`; personagem renderizado em WebGL (`data-render="3d"`), sem rolagem lateral (`scrollWidth` igual à largura) e sem texto cortado nas capturas. Limitação: capturas locais com Chromium/Puppeteer e SwiftShader; conferir também no aparelho do proprietário após o deployment.

## Passe de fidelidade com modelos 3D reais (GLB) — 09/12/2026

O proprietário aprovou a direção com “ficou top”, mas corrigiu que ainda não estava 100% igual à imagem-conceito e escolheu explicitamente **“Fazer com modelos 3D de verdade”**, rejeitando cenário pré-renderizado. Isso não é aprovação final.

- **Personagem GLB real:** os quatro modelos modulares (`heroi-feminino`, `heroi-masculino` e leves) foram transformados por script reprodutível em `tools/personagem/fidelidade/` para proporções de cabeça grande/corpo pequeno, com faixa vinho, colete bege, tranças frontais no estilo `tranca`, bolsa transversal e botas; peças nomeadas, materiais, 26 juntas, animações e morphs preservados. `montar()` carrega GLB em alta/leve e usa o procedural como fallback se o GLB falhar; 2D segue como reserva sem WebGL.
- **Acampamento GLB real:** tenda, mesa Biblioteca, quadro Desafio diário, baú Recompensas, fogueira, pinheiro e barril em `public/models/acampamento/`, gerados por `tools/acampamento/` com partes nomeadas e texturas embutidas. Na qualidade alta substituem os procedurais sem bloquear a cena; na leve e em falha permanecem os procedurais. Céu, colinas, montanhas, grama e florestas distantes seguem 3D procedural.
- **Central/UI:** convés inferior na ordem da referência (navegação acima das ações), HUD/Missões/plaquinhas refinados, retrato com fallback 2D e enquadramento de rosto.
- **Validação:** typecheck verde; suíte completa 398 aprovados, 2 ignorados, 34 arquivos; `build:previa` 17.795.750 bytes/118 arquivos; `build:site` 17.815.344 bytes/119 arquivos. Capturas WebGL reais (SwiftShader) em `conceitos-visuais/fidelidade-conceito/` fora do repositório.
- **Limites honestos:** ainda não é 100% igual à imagem gerada. O personagem é deformação do modelo modular existente, não escultura nova: rosto/cabelo/colete seguem estilizados e menos refinados que a referência. Props são geometria gerada por script, não escultura de artista. Falta conferência do proprietário no aparelho e medição de performance; sem aprovação final, publicação oficial, novo AAB ou testadores.
- **Publicação dos binários:** snapshot GitHub só aceita texto; os GLB precisam ir por commit Git normal/upload binário ou serem regenerados pelos scripts. O build da Cloudflare já inclui os GLB de `public/models/`.

## Personagem refeito (feminino e masculino) — 09/12/2026

Proprietário aprovou acampamento/UI e rejeitou só o personagem GLB, pedindo o da print nos dois corpos. Personagem de geometria própria refinado volta a ser a fonte (`modeloEmUso='procedural'`): olhos maiores/brilhantes, pele clara quente, cabelo liso volumoso, faixa larga, tranças grossas, bolsa maior. Capturas dos dois corpos em `conceitos-visuais/personagem-print/`. Sem aprovação final; não é 100% igual à imagem gerada.
