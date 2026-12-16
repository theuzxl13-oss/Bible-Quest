# Modelos gerados da imagem-conceito (rig + personalização + integração)

Modelos 3D gerados a partir da print-conceito (peça única, sem esqueleto),
rigados por `riggar.py` e integrados de forma reversível. A personalização
de **cor** funciona no próprio modelo gerado, repintando a textura por
região (máscaras de `mascaras.py`, runtime em `src/character3d/gerado.ts`):
pele (6 tons), cor do cabelo (6 + livre), túnica (8 itens, tingimentos,
listras/barra), manto como colete recolorido (8 itens), cinto/faixa,
calçado recolorindo as botas, cor do couro (botas + bolsa), rosto e
expressão. O que muda a **forma** — barba, estilos de cabelo fora dos da
print (feminino longo/trança; masculino curto/médio/cacheado), acessórios
além da bolsa, tirar a bolsa no feminino, cor dos olhos — usa o personagem
procedural. Matriz completa e testada em `src/data/character/modeloGerado.ts`.

## Arquivos

- `public/models/personagem/gerado-feminino.glb` — alta (631.316 bytes, 9.914 triângulos, textura JPEG 1024) — **modelo TRELLIS de textura nativa** desde 12/12/2026
- `public/models/personagem/gerado-feminino-leve.glb` — leve (329.812 bytes, 7.409 triângulos, textura JPEG 512) — idem
- `public/models/personagem/gerado-masculino.glb` — alta (768.140 bytes, 12.314 triângulos, textura JPEG 1024) — **modelo TRELLIS de textura nativa** desde 12/12/2026
- `public/models/personagem/gerado-masculino-leve.glb` — leve (434.248 bytes, 9.211 triângulos, textura JPEG 512) — idem
- `public/models/personagem/gerado-<corpo>[-leve]-mascara.png` — máscaras de
  região da recolorização (135.405/44.978 bytes feminino alta/leve;
  134.731/46.994 masculino), baixadas só quando há cor fora do padrão.

Os dois corpos estão rigados e integrados (11/12/2026), sem aprovação final.
As constantes de proporções medidas no feminino serviram ao masculino sem
ajuste (proporções próximas; conferido em captura na Central).

## Regerar um modelo (ex.: o masculino)

Com o GLB gerado em mãos (peça única texturizada, como o feminino), rode da
raiz do repositório:

```sh
python3 tools/personagem/gerado/riggar.py <masculino-gerado-texturizado-2048.glb> \
  public/models/personagem/gerado-masculino.glb --nome gerado-masculino \
  --referencia tools/personagem/gerado/referencias/masculino.png
python3 tools/personagem/gerado/riggar.py <masculino-gerado-texturizado-2048.glb> \
  public/models/personagem/gerado-masculino-leve.glb --leve --nome gerado-masculino-leve \
  --referencia tools/personagem/gerado/referencias/masculino.png
python3 tools/personagem/gerado/mascaras.py public/models/personagem/gerado-masculino.glb \
  public/models/personagem/gerado-masculino-mascara.png masculino
python3 tools/personagem/gerado/mascaras.py public/models/personagem/gerado-masculino-leve.glb \
  public/models/personagem/gerado-masculino-leve-mascara.png masculino
```

Use as fontes texturizadas em 2048 (`*-gerado-texturizado-2048.glb`): a
limpeza trabalha nessa resolução e reduz para 1024/512 no fim. O runtime já
procura esses nomes (`arquivoModeloGerado`/`arquivoMascaraGerado`), e os
testes de `src/test/modelo-gerado.test.ts` validam os oito arquivos. Ao
regenerar máscaras, confira as medianas impressas com `MEDIANAS` em
`src/character3d/gerado.ts` (referência de sombreamento da repintura).
Requisitos: só `numpy` e `Pillow`. O `riggar.py` normaliza altura (1,70 m),
pés no chão, frente para +Z (detectada pela ponta das botas), suaviza a
malha contra crateras/dobras, calcula normais difundidas pela vizinhança,
cria o esqueleto de 17 ossos com skinning por regiões, grava os clipes
`Idle`, `Aceno`, `Comemoracao`, `Caminhada` e `Reacao`, os morphs de
expressão (`Piscar`/`Sorriso`/`Alegria`/`Surpresa`/`Tristeza`) e limpa a
textura (ver seção abaixo).

Se um modelo tiver proporções muito diferentes (queixo/ombros/cotovelos em
outras frações da altura), ajuste as constantes `OSSOS`/`SEGMENTOS` no topo
de `riggar.py` e confira os gestos em captura antes de aceitar — amplitudes
são modestas de propósito, porque a malha é fundida (manga, saia e bolsa
deformam junto com o corpo).

## Limites

- Sem peças separadas nem dedos: forma de roupa/cabelo/acessório não troca
  (manto = colete recolorido, calçado = botas recoloridas); cor troca por
  repintura de região, com falhas finas possíveis onde a classificação da
  máscara erra (sombra escura, bordado, lateral/costas projetadas).
- Textura projetada da referência: frente boa, lateral/costas mais fracas.
  Rotas gratuitas sem conta com textura nativa (Hunyuan3D-2.1, TRELLIS,
  Stable Fast 3D, InstantMesh) foram tentadas em 11/12/2026 e barraram em
  cota anônima esgotada ou erro do Space; sem conta do proprietário, não
  foi forçado.
- Expressão é deformação da malha fundida + boca pintada; sem boca aberta
  de verdade/dentes. Resíduo fino de emenda pode aparecer de muito perto,
  e a membrana braço↔saia da malha fundida ainda deforma nos gestos
  (menos que antes; ver seção abaixo).
- Não é escultura de artista nem aprovação final do proprietário; a
  declaração de recursos de IA da Play precisa ser revista antes de
  qualquer envio com estes modelos (ver `docs/planos/REDESIGN_VISUAL_1_0.md`).

## Correções restantes sem custo (11/12/2026, aguardando conferência)

O proprietário escolheu "arrumar tudo que der sem custo":

- **Personalização no gerado** pela repintura por região descrita acima
  (matriz em `modeloGerado.ts`, aviso do guarda-roupa atualizado). O padrão
  continua pixel-idêntico à print: a repintura é ancorada na opção padrão
  de cada região e só entra quando a escolha difere dela.
- **Expressões mais legíveis:** morphs ampliados (cantos da boca,
  bochechas, olhos que sorriem, sobrancelhas da surpresa) + boca pintada
  por expressão na textura (arco do sorriso, boca aberta no Alegre, "o" na
  Curiosa), além do piscar.
- **Manga/emenda:** pesos suavizados pela vizinhança, mão/antebraço e
  barra da manga seguindo cotovelo/punho (a mão tinha até ~70% de peso no
  quadril e virava lâmina), membrana braço↔saia acompanhando o braço,
  gestos com ombro/cotovelo rebalanceados, cura de emenda estendida ao
  corpo todo onde um lado amostra o fundo do atlas e dilatação (padding)
  da textura. Capturas antes/depois em
  `conceitos-visuais/personagem-gerado-falhas/` fora do repositório.
  Limite restante: no feminino, a comemoração ainda levanta a membrana
  vestido↔mão (malha fundida); de perto há deformação sob a manga.

## Correção do braço torto (11/12/2026)

O proprietário viu o braço esquerdo "meio tortinho" na Central. Causa dupla:
(1) o clipe Aceno tinha o cotovelo dobrando para o lado errado (ombro 1,30 +
cotovelo −1,05 = antebraço pendurado com cotovelo espetado; a Comemoração
tinha o mesmo sinal trocado nos dois braços); (2) a mão estava presa ao osso
do quadril no skinning (56–62% do peso), então não acompanhava o braço.
Correção em `riggar.py`: gestos refeitos com cotovelo dobrado natural (manga
para baixo, antebraço erguido — a manga sino fundida vira "asa" se o ombro
ergue muito), máscara de pele do antebraço/mão pela cor da textura seguindo
cotovelo/punho, manga seguindo o ombro e lateral da saia presa ao quadril,
máscaras suavizadas pela vizinhança da malha. Os 4 GLBs foram regenerados;
capturas antes/depois em `conceitos-visuais/personagem-gerado-central/braco-*`
fora do repositório. Limite restante: de perto ainda há deformação/esticada
sob a manga nos gestos (malha fundida, sem peças separadas).

## Expressões e emenda do rosto (11/12/2026)

O proprietário aprovou o braço e pediu as expressões/Rosto do Personalizar
(as miniaturas do gerado mostravam o rosto "rachado" e as outras opções o
procedural). `riggar.py` agora também: (1) gera morph targets esparsos de
expressão por região do rosto (centros medidos: olhos ±0,065/0,855,
sobrancelhas 0,905, boca 0,765, em frações da altura); (2) iguala normais
dos vértices duplicados da costura do atlas; (3) cura a textura ao longo
das arestas de costura do rosto. Runtime aplica piscar/expressão e pinta
sobrancelhas marcantes/sardas na cópia da textura. Capturas em
`conceitos-visuais/personagem-gerado-expressoes/` fora do repositório.
Limite: resíduo fino da emenda pode aparecer de muito perto; expressão é
deformação da malha fundida, sem boca aberta/dentes.

## Limpeza visual/textura — riscos no rosto e detalhes (12/12/2026, aguardando conferência)

O proprietário viu o rosto "meio riscado" e pediu resolver também os
detalhes. Causa medida (três frentes, não uma): (1) o atlas xatlas é muito
fragmentado (cobertura ~60-65% em 1024) com fundo quase preto entre cartas
(36-44% dos texels) — bilinear/mipmap na borda de cada carta amostravam o
fundo e desenhavam tracinhos escuros no rosto, túnica/bordado, colete,
bolsa e botas, e o JPEG com subamostragem de croma espalhava o halo; a
dilatação antiga (7 voltas) não vencia os vãos. (2) A projeção frontal
manchava as laterais do rosto (cor do cabelo vazando na bochecha) e cartas
vizinhas discordavam de cor ao longo da costura (linha no meio do rosto
masculino). (3) A malha gerada é "amassada" na escala do vértice: normais
cruas divergiam muito entre vizinhos e cada vértice fora da curva virava
um pontinho escuro no sombreamento, além de crateras côncavas no corpo.

Passe reproduzível em `riggar.py` (`limpar_textura` + `suavizar_malha` +
normais difundidas), sem custo/conta: preenchimento total do fundo do
atlas por inpainting em pirâmide a partir do interior erodido das cartas
(o anel externo vem contaminado do bake), repintura de ilhas escuras
isoladas cercadas de cor clara no corpo, remoção seletiva de respingos,
suavização da pele por difusão mascarada em pirâmide só onde o texel é bem
mais escuro que o entorno (olhos/sobrancelhas/boca excluídos por elipse),
harmonização das emendas no corpo todo (no rosto puxando para o lado mais
claro), JPEG 4:4:4 (qualidade 88 alta/84 leve), sampler com clamp em vez
de repeat, vértices fora da referência suavizada e crateras côncavas
puxados, e normais difundidas pela vizinhança soldada. Runtime
(`gerado.ts`): anisotropia 8 + mipmaps + clamp na textura original e na
repintada; máscaras com fundo totalmente preenchido (a repintura vale no
padding) e `MEDIANAS` remedidas. Os 4 GLBs e as 4 máscaras foram
regenerados das fontes 2048 mantendo rig/clipes/morphs; braço corrigido,
expressões/piscar, acessórios sobrepostos e personalização completa
conferidos em captura (antes/depois de rosto ampliado e corpo inteiro dos
dois, detalhe, lado/costas, gesto/expressão, Central e Personalizar em
`conceitos-visuais/personagem-gerado-limpeza/` fora do repositório).

Resíduo honesto: de muito perto ainda há manchas escuras finas na
manga/túnica feminina e na gola/pescoço, a linha central do rosto
masculino virou um resíduo fino visível só em ampliação extrema, e
lado/costas continuam os da projeção (lateral feminina é a mais fraca,
com faixas de cor trocada). Não é aprovação final do proprietário.

## Limpeza agressiva v2 — manchas ainda visíveis na Central (12/12/2026, aguardando conferência)

O proprietário mandou print da Central com riscos escuros ainda visíveis no
rosto, túnica lilás, colete e botas da feminina. Causa medida: texels
escuros/malva dentro das cartas (o bake da projeção escurece as crateras
da malha fundida) somados ao sombreamento das crateras; a classificação
por cor excluía justamente o texel manchado e a referência em pirâmide
do atlas virava média malva. Passe novo em `riggar.py`
(`_repintura_agressiva`, depois da limpeza anterior), sem custo/conta:
(1) atlas — fonte estrita por região, dono do texel pela fração local de
fonte, candidato inclui o gap entre cartas, achatamento do sombreamento
pintado; (2) grade (x,y) — referência local por região só dos texels-
fonte estritos, candidato posicional com guardas de cor; (3) referência
limpa projetada na frente (`--referencia referencias/<corpo>.png`, imagens-
conceito guardadas nesta pasta): onde a referência é clara e o texel é
escuro, repinta a cor dela. Fecha com gap do atlas por vizinho coberto
mais próximo (Voronoi), crateras puxadas com limiar menor, normais
difundidas 32 voltas e JPEG 4:4:4 qualidade 92/88. Os 4 GLBs e as 4
máscaras foram regenerados das fontes 2048; `MEDIANAS` em `gerado.ts`
remedidas. Capturas antes/depois (Central no tamanho da print, frente,
rosto, tronco, botas, lado, costas) em
`conceitos-visuais/personagem-gerado-limpeza-v2/` fora do repositório,
com os modelos anteriores em `antes-modelos/`.

Resíduo honesto: na distância da Central rosto e roupa ficaram limpos
nos dois corpos; em ampliação moderada ainda há marcas finas na manga/
saia feminina e no colete (crateras da malha fundida + texels de dobra),
tranças laterais mais claras que o topo e lado/costas continuam os da
projeção. Não é aprovação final do proprietário.


## Troca do feminino pelo TRELLIS (textura nativa) — 12/12/2026, aguardando conferência

O proprietário aprovou trocar o feminino pelo modelo gerado no TRELLIS
oficial (conta gratuita do Hugging Face; textura nativa completa, sem
riscos, lado/costas coerentes), pedindo o máximo de fidelidade à print.
Pipeline: `riggar.py --nativo --suavizar 0` (o modo `--nativo` troca a
limpeza da textura projetada por `ajustar_textura_nativa`: levanta o
sombreamento assado, aquece cabelo/colete/botas quase pretos, suaviza o
rubor, reforça faixa vinho só onde o vermelho já domina, bordado dourado,
sobrancelhas castanhas e olhos com íris/brilho; normais difundidas como
antes) + skinning ajustado às proporções novas (sem transferência da
membrana braço↔saia, que virava "asa"; lateral da saia mais larga/presa;
antebraço só na pele). Rig de 17 ossos, clipes, morphs de expressão/
piscar, acessórios sobrepostos e personalização completa preservados;
máscaras refeitas e MEDIANAS femininas remedidas em `gerado.ts`.
O feminino anterior (textura projetada) ficou em `reserva/` com instruções
de volta. O masculino foi gerado no TRELLIS e integrado no mesmo dia com o mesmo
comando `--nativo` (máscaras/MEDIANAS remedidas; reserva do projetado em
`reserva/`). Resíduo honesto: rosto menos fiel à print que o
projetado (olhos/faixa), faixa mais fina, comemoração ainda deforma a
lateral do colete de perto; sem aprovação final do proprietário.


## Variações 2 aprovadas — 12/12/2026

O proprietário achou a primeira geração TRELLIS feia (rosto preocupado, cabelo
masculino avermelhado) e aprovou gerar 2 variações de cada corpo e integrar
**Feminina 2 + Masculino 2** (rosto sereno, olhos vivos, cabelo masculino
natural). Mesmo pipeline `--nativo --suavizar 0`, rig/clipes/morphs,
máscaras e MEDIANAS remedidas, personalização completa e acessórios
preservados. A geração TRELLIS anterior ficou em `reserva/trellis-v1/`
(8 arquivos; voltar = copiar para `public/models/personagem/` e restaurar as
MEDIANAS anteriores registradas no histórico). Capturas em
`conceitos-visuais/personagem-variacoes2/` fora do repositório. Sem
aprovação visual final no link publicado.


## Feminina A + Masculino B — 13/12/2026

Novas variações TRELLIS geradas a pedido do proprietário (ele delegou a
escolha): integradas **Feminina A + Masculino B**, o par mais fiel à print
(masculino bem melhor que o anterior; Feminina A acerta a roupa lilás).
Mesmo pipeline `--nativo --suavizar 0`, com dois ajustes novos em
`ajustar_textura_nativa`: íris clara/cinzenta vira castanho quente (limiar
de luminância ampliado) e a sombra tipo "barbinha" sob a boca/queixo é
suavizada para tom de pele. Rig/clipes/morphs, máscaras e MEDIANAS
remedidas, personalização completa e acessórios preservados. O par
anterior (Feminina 2 + Masculino 2) ficou em `reserva/variacoes2/`
(8 arquivos; voltar = copiar para `public/models/personagem/` e restaurar
as MEDIANAS anteriores do histórico). Capturas em
`conceitos-visuais/personagem-femininaA-masculinoB/` fora do repositório.
Sem aprovação visual final no link publicado.
