# Histórico de atualizações

Todas as versões do Bible Quest, da mais recente para a mais antiga. Cada mudança no projeto ganha uma entrada no topo deste arquivo.

## Preparação do AAB versionCode 4 para o teste fechado — 17/12/2026

- Matheus autorizou fazer tudo o que fosse possível para o lançamento da fase de teste. `versionCode` subiu de 3 para 4 (`android/app/build.gradle`), etiqueta `android-v1.0.0-4`: o AAB versionCode 3 salvo na Play Console tem o masculino anterior, com cajado, e deve ser substituído pelo novo (masculino novo sem cajado + correções dos testes gerais). Declarações da Play Console atualizadas.
- Hashes dos 19 modelos em `tools/android/baixar-modelos.mjs` conferidos contra o site oficial publicado: tamanho e SHA-256 batem local e no site, incluindo o masculino novo sem cajado.
- Capturas da loja refeitas (7, 1080×1920) com o masculino sem cajado e as correções; prancha para conferência.
- Sem aprovação do deployment de assinatura e sem envio para revisão da Play nesta etapa: faltam os 12 e-mails dos testadores e o ok do Matheus na aprovação do deployment.

## Correções dos testes gerais (Marcelino + Claude) — 17/12/2026

- Link da Política de Privacidade dentro do jogo (Sobre) agora aponta para https://bible-quest-8ja.pages.dev/privacidade/ (antes: GitHub Pages antigo, que dizia sem internet/sem permissão). Docs de lançamento/Supabase alinhados.
- Links da vitrine (Modos, Como funciona, Galeria, Conhecer os modos e logotipo) rolam até a seção sem trocar o hash do HashRouter — não abrem mais "Este caminho não está no mapa".
- Texto do masculino atualizado: "Aventureiro de túnica e bolsa" (cajado retirado).
- Rótulos da Central (Biblioteca/Desafio diário/Recompensas): texto HTML só para leitor de tela, pois a placa 3D já nomeia o objeto — sem duplicar nem cortar no celular; selo encostado na etiqueta.
- Pintura retirada também da página de detalhe da fase (`ExperiencePage`); `QuadroArte` aceita ficar sem arte.
- Contraste: etiquetas de dificuldade com fundo claro e texto escuro; atalho roxo do Quiz com texto branco.
- Painel administrativo (protótipo sem autenticação) só existe em desenvolvimento; fora do site público e do Android.
- Docs contraditórias corrigidas (README/CONTEXTO: única permissão INTERNET para login Google opcional).
- Validação: typecheck verde; suíte completa 434 aprovados, 2 ignorados; `build:site` verde com variáveis públicas do Supabase. Sem deploy nesta etapa.

## Cajado do masculino novo removido — 17/12/2026

- Matheus viu o cajado do masculino novo "no ar sozinho" (longe da mão) e decidiu tirar o cajado de vez. Novo `tools/personagem/gerado/remover_cajado.py` degenera os triângulos do cajado (máscara de madeira/eixo + tubo geométrico em volta do eixo) nos GLBs alta/leve, sem tocar nos vértices da mão/roupa — sem buraco nem deformação. Hashes em `tools/android/baixar-modelos.mjs` atualizados; versão com cajado em `tools/personagem/gerado/reserva/masculino-com-cajado-2026-12-17/`. Feminina intacta.

## Masculino Tripo novo no padrão da feminina — 17/12/2026 (aguardando conferência)

- Matheus gerou um masculino novo no Tripo a partir da referência preparada no padrão dela (corpo fino, rosto oval estreito) e pediu integrar. Mesmo pipeline pesado: gltfpack `-si 0.010 -noq` (alta, 49.614 triângulos) / `-si 0.006 -se 0.02 -noq` (leve, 32.278) + `riggar.py --textura-intacta --suavizar 0 --textura 2048/1024 --sem-girar`, máscaras 2048/1024 refeitas e MEDIANAS masculinas remedidas. Arquivos: alta 2.752.900 bytes, leve 1.595.536. Feminina intacta; masculino anterior em `tools/personagem/gerado/reserva/masculino-tripo-2026-12-16/` com as MEDIANAS dele.
- A limpeza de rosto do riggar lavava o olho direito e quebrava a sobrancelha deste modelo (o original é limpo): novo `--sem-limpeza-rosto` no `riggar.py`, usado aqui. Cajado único rígido reaplicado com eixo remedido (99% quadril alta/leve); rosto travado, Idle leve e sem gesto de braço preservados.
- Proporção medida: mesma altura (1,70) e profundidade igual à dela (0,449 × 0,452 m), então a afinação 0,88 do modelo anterior foi removida do runtime. Julgamento honesto: silhueta e rosto agora no padrão dela (olhos limpos dos dois lados, sem brincos); resíduos em zoom: queixo mais pontudo, nariz mais rosado e cabelo mais volumoso que o dela. Comparativo em `conceitos-visuais/personagem-masculino-novo-2026-12-17/` fora do repositório. O AAB versionCode 3 na Play Console ainda tem o masculino anterior; aprovar este pede versionCode 4 antes dos testadores.

## Proporção do masculino aproximada da feminina — 17/12/2026

- Matheus achou o masculino muito diferente da feminina, "esticado/meio bugado". Medição dos GLBs: mesma altura (1,70), mas ele é ~18% mais largo (0,81 × 0,69) e bem mais profundo (0,65 × 0,45), com rosto largo/achatado. Correção em `src/character3d/gerado.ts`: escala só de largura/profundidade dele em 0,88 (altura intacta), aproximando a silhueta da dela sem mexer nela, no rosto travado nem no cajado. Limite honesto: o formato do rosto/cabelo dele continua o do modelo Tripo; igualar de verdade o padrão dela exigiria gerar um masculino novo no Tripo a partir de referência mais parecida com ela.

## versionCode 3 para o AAB do teste fechado — 16/12/2026

- A tentativa com a etiqueta `android-v1.0.0-2` falhou porque a conferência antiga do workflow rejeitava qualquer permissão do sistema, incluindo `android.permission.INTERNET`, necessária ao login Google opcional e à sincronização. A permissão foi mantida (é a única do manifesto) e a conferência local do workflow passou a aceitar somente INTERNET, além da permissão interna do AndroidX.
- Como a etiqueta do versionCode 2 já foi consumida, o próximo AAB usa versionName 1.0.0/versionCode 3, etiqueta `android-v1.0.0-3`. Snapshot de texto enviado à branch `claude/bible-quest-android`; arquivos em `.github/workflows/` não sobem pela integração do GitHub.

## Código atual na branch Android para o teste fechado — 16/12/2026

- Matheus autorizou lançar todas as atualizações na Play para os 12 testadores testarem a nova versão. Código atual (par Tripo aprovado, Pentateuco completo, login Google, Quiz igual ao História, fases sem imagem) enviado por snapshot de texto para a branch `claude/bible-quest-android`, versionName 1.0.0/versionCode 2.
- Binários não vão no snapshot: novo `tools/android/baixar-modelos.mjs` baixa os 19 modelos (gerado alta/leve + máscaras, herói alta/leve e acampamento) do site oficial publicado, conferindo tamanho e SHA-256 de cada um; o fluxo `android-lancamento` roda esse passo antes dos testes/build e confere os modelos gerados dentro do AAB; como a integração do GitHub não tem permissão para alterar arquivos em `.github/workflows/` (403 no snapshot), os hooks `pretest`/`prebuild:android` do `package.json` rodam o mesmo download, então o fluxo já publicado na branch também gera o AAB completo. Capturas PNG da loja e reservas/binários de `tools/` ficam fora do envio (capturas seguem locais para subir na Play Console).

## Quiz igual ao História e fases sem imagem — 16/12/2026

- Pedido do Matheus: gráfico do Modo Quiz igual ao do Modo História. Mapa do Quiz agora usa as regiões pintadas verdes do Éden/Dilúvio (mesmos estandartes, placas e cores do História, sem caminho de pedra cinza nem identidade azul); cenários das partidas/treino do Quiz também verdes como os do História.
- Imagem das fases retirada: janela da fase (História e Quiz) e introdução da cena não mostram mais a imagem da fase (ex.: Criação do mundo).

## Par Tripo aprovado, capturas e pacote do teste — 16/12/2026

- Matheus aprovou o par Tripo. Capturas da loja refeitas 1080×1920 (7, captura web do build Android, perfil Lia criado pela interface): Central, mapa da História/Pentateuco, fase, desafio, Personalizar só o nome, Biblioteca e mapa do Quiz, em `docs/lancamento/google-play/capturas/` — aguardando aprovação dele.
- Declarações da Play conferidas/atualizadas (`PLAY_CONSOLE_DECLARACOES.md`): recursos gerados por IA (par Tripo + capturas), login Google opcional, segurança dos dados e exclusão de conta; licença Tripo registrada com a decisão dele de seguir sem confirmação escrita.
- Pacote Android preparado localmente: `build:android` com variáveis públicas do Supabase + `cap sync android`, versionName 1.0.0/versionCode 2, manifesto só INTERNET + deep link. Nenhum AAB assinado gerado nem envio à Play (etiqueta `android-v1.0.0-2` só com aprovação dele).
- Teste de migração ajustado ao cajado único (acessório removido); suíte completa: 432 aprovados, 2 ignorados e o timeout intermitente conhecido do fluxo longo (personagem 16/16 após ajuste).

## Rosto do masculino corrigido — 15/12/2026 (aguardando conferência)

- Matheus viu o rosto dele ainda um pouco deformado. Investigação medida: morphs já estavam em 0 no runtime e a distorção de arestas no Idle é mínima (média <0,1% no rosto, p95 ~2% no queixo) — a deformação é da forma/textura parada: sobrancelha direita partida em dois fragmentos com faixa clara, metade da íris direita cinza (cunha) e facetas no queixo/testa. Pintar direto no atlas não funciona: o atlas do Tripo é fragmentado e ~10% dos texels são sobrepostos (texel do olho também é amostrado pela têmpora), então a pintura vaza para o lugar errado (testado e descartado).
- Correção em `tools/personagem/gerado/corrigir_rosto_masculino.py`: o rosto frontal foi renderizado e corrigido em 2D (clone espelhado do olho/sobrancelha esquerdos, que estavam bons, + nariz menos rosado; referência em `tools/personagem/gerado/referencias/rosto-masculino-corrigido.png`) e assado numa faixa nova à direita da textura (alta 2048→3072 de largura, leve 1024→1536; máscaras acompanham). Só os triângulos da frente do rosto são remapeados para a faixa (vértices duplicados, morphs copiados). Junto: normais do rosto suavizadas (some a linha de faceta do queixo) e pesos do rosto/queixo travados no osso da cabeça (o queixo tinha só ~59% na cabeça). Feminina intacta; masculino anterior em `tools/personagem/gerado/reserva/rosto-masculino-antes-2026-12-15/`. Resíduos honestos em zoom: costura fina no canto interno do olho direito, confete pequeno no cabelo lateral esquerdo e brincos herdados da referência. Comparativo antes/depois em `conceitos-visuais/personagem-rosto-masculino-corrigido/` fora do repositório. Licença do Tripo gratuito segue incerta para a Play (teste).

## Um cajado só no masculino — 15/12/2026 (aguardando conferência)

- Matheus mostrou print com dois cajados no masculino: o fundido no modelo Tripo e o cajado acessório do preset antigo. O preset do masculino não equipa mais acessório (`acessorios: []` em `bases.ts`) — a `identidadeFixa` normaliza aparências salvas com cajado — e `geradoExtras.ts` ignora cajado acessório no masculino como garantia em qualquer tela (Personalizar/Central/miniaturas). Capturas com aparência antiga salva em `conceitos-visuais/personagem-cajado-unico/` fora do repositório: um cajado só, o do personagem.

## Cajado rígido e fim do aceno — 15/12/2026 (aguardando conferência)

- Matheus viu o cajado bugado e o acenar no masculino novo. Causa medida: o cajado fundido tinha os pesos divididos entre quadril (33%), cabeça (24%), ombro-d (15%) e joelho-d (14%) — qualquer gesto entortava/esticava o cajado; e mesmo misturados com peso baixo, aceno/comemoração puxavam manga/saia/bolsa da peça única como asa.
- Novo `tools/personagem/gerado/cajado_rigido.py` (pós-processo idempotente sobre o GLB rigado): vértices de madeira perto do eixo medido do cajado vão para ~100% do osso do quadril (alta: 1.204 vértices, 99,5% quadril; leve: 732, 99,3%), com borda suavizada na mão. O cajado fica plantado e rígido, sem deformar no Idle nem no giro arrastando.
- Em `src/character3d/gerado.ts`, nenhum gesto que levante o braço toca mais nesta versão (aceno/comemoração/caminhada/reação viram só o Idle leve, nos dois personagens); os clipes seguem no GLB para atualização futura. Rosto travado, roupa travada e giro só arrastando preservados. Capturas antes/depois em `conceitos-visuais/personagem-cajado-aceno/` fora do repositório. Licença do Tripo gratuito segue incerta/pública/não-comercial para a Play (teste).

## Masculino Tripo novo, da referência perfeita — 15/12/2026 (aguardando conferência)

- Matheus gerou um novo masculino no Tripo a partir da referência perfeita de fundo branco (mesmo rosto bonito da feminina) e compartilhou o GLB (~190 MB, ~5,0 milhões de triângulos). Substituído **só o masculino**, mesmo pipeline pesado: gltfpack `-si 0.010 -noq` (alta, 49.956 triângulos) / `-si 0.006 -se 0.02 -noq` (leve, 31.196) + `riggar.py --textura-intacta --suavizar 0 --textura 2048/1024 --sem-girar` (novo `--sem-girar`: a detecção de frente pela ponta das botas errou neste modelo — ele já vinha de frente para +Z e o giro punha o personagem de costas, com a limpeza de rosto pintando a nuca). Arquivos: alta 2.834.744 bytes, leve 1.567.812, máscaras 2048/1024 refeitas e MEDIANAS masculinas remedidas em `gerado.ts`. Feminina intacta; masculino anterior em `tools/personagem/gerado/reserva/masculino-tripo-anterior-2026-12-15/` com as MEDIANAS dele. Rig/gestos leves/rosto travado/roupa travada/giro arrastando preservados (giro conferido na Central: 0 → 1,560 arrastando → volta a ~0).
- Julgamento honesto: rosto bem mais perto do dela (olhos grandes vivos, sardas, rubor, bochechas cheias) e costas limpas; resíduos em zoom: sobrancelha direita quebrada com mancha clara, cunha clara na íris esquerda, brincos pequenos herdados da referência e queixo um tico angular. Licença do Tripo gratuito segue incerta/pública/não-comercial para a Play (teste). Comparativo anterior × novo × ela e Central em `conceitos-visuais/personagem-masculino-novo-tripo/` fora do repositório. Sem deploy; aguardando conferência do Matheus.

## Central: boneco gira só arrastando — 15/12/2026 (aguardando conferência)

- Matheus pediu o boneco rodando na Central e corrigiu: **não girar sozinho** — só arrastando o personagem para os lados (360°). Em `src/character3d/acampamento.ts`, o arrasto horizontal em cima do boneco gira a raiz do modelo (0,012 rad/px, volta completa em ~524 px), sem deformar rosto nem manga; clique/toque curto continua selecionando o personagem e arrasto vertical continua rolando a página (`touch-action: pan-y`). Ao soltar, fica exatamente onde parou (sem inércia) e, após 5 s parado, volta suave de frente pelo caminho mais curto; voltar à Central também começa de frente. Com redução de movimento, o arrasto continua valendo (quem gira é o usuário), mas sem a volta automática. Cursor `grab`/`grabbing` no mouse. Teste de regressão em `central.test.tsx` (sem rotação automática no laço). Capturas em `conceitos-visuais/personagem-giro-arrasto/` fora do repositório: frente, arrastado de lado (89°), solto parado e volta à frente, com o ângulo medido (`data-giro`) 0 → 1,560 → 1,560 → 0,016.

## Masculino Tripo: rosto aproximado do estilo da feminina — 15/12/2026 (aguardando conferência)

- Matheus notou que o rosto dela está mais original/na forma querida e o dele mais estreito, olhos menores e mais velho. Sem trocar o modelo, `tools/personagem/gerado/aproximar_rosto_masculino.py` pintou na textura dos GLBs masculino alta/leve guiado pela posição 3D (íris âmbar mais viva como a dela, rubor rosado nas bochechas, sardas leves, nariz menos rosado, pele um tico menos clara) e ajustou a forma de leve (bochechas mais largas/cheias, parte baixa do rosto 5% mais curta). Rosto continua travado, corpo mexendo leve, roupa travada e identidade fixa. Tentativas mais fortes (sardas/rubor marcados, clarear sobrancelha, linha de cílios pintada) manchavam/pioravam e foram descartadas; o ganho é sutil e honesto — a forma dos olhos/olhar e a mancha clara na sobrancelha direita são do modelo Tripo e persistem. Comparativo em `conceitos-visuais/personagem-masculino-rosto/` fora do repositório.

## Personagens Tripo: rosto travado, corpo leve na Central — 15/12/2026 (aguardando conferência)

- Matheus viu o rosto deformar 1–2 s depois de entrar no site (sorriso ocasional do idle + piscar, via morphs) e decidiu: corpo mexe leve, rosto 100% travado. Em `src/character3d/gerado.ts` todos os morphs (Piscar/Sorriso/Alegria/Surpresa/Tristeza) ficam sempre em 0, em repouso e em qualquer pose/gesto, e a boca pintada de expressão não é mais aplicada — o rosto é sempre o original do modelo. As animações do corpo (clipes do esqueleto) continuam.
- Personalizar agora só muda o nome: a escolha de expressão saiu da tela e `identidadeFixa` apaga a expressão de aparências salvas antigas (ao carregar, abrir o Personalizar e salvar); textos da Central/Configurações/criação/README/loja ajustados. `EXPRESSOES`/`definirExpressao` ficam guardados para uma atualização futura.
- Central só com Idle suave/respiração: sem aceno ao chegar/voltar (estica a manga da peça única) e sem gestos automáticos periódicos; a comemoração leve ao tocar em Modo História continua, outros gestos pedidos viram Idle. Em qualquer tela, os gestos do modelo gerado entram misturados ao Idle com peso baixo (aceno/reação 0,25, comemoração 0,3, caminhada 0,6) — movimento bem pequeno, sem levantar o braço a ponto de puxar a membrana da manga.
- Licença do Tripo gratuito segue incerta/pública/não-comercial para a Play (teste, não lançamento).

## Personagens Tripo: variante "mais pesada" aprovada e aplicada — 15/12/2026

- Matheus aprovou publicar a versão mais pesada ("Aprovo, publica a versão mais pesada"). Os 4 GLBs menos decimados e as 4 máscaras foram copiados para `public/models/personagem/` (alta ~49 mil triângulos/textura 2048, feminina 2.327.568 bytes e masculino 2.666.488; leve ~30–34 mil/1024, 1.231.896/1.575.784), mantendo rig, gestos, rosto limpo, roupa travada e identidade fixa; tetos de `modelo-gerado.test.ts` atualizados (50 mil/34 mil triângulos, máscara 2048/1024). A versão leve anterior ficou em backup fora do repositório (`tripo/mais-pesado/backup-atual/`). Limite que persiste: membrana manga↔túnica no aceno. Licença do Tripo gratuito segue incerta/pública/não-comercial para a Play.

## Personagens Tripo: variante "mais pesada" em teste local — 15/12/2026 (histórico do teste)

- Matheus achou o par Tripo "torto" no jogo comparado ao original e ficou de testar encolher menos. Variante gerada localmente dos originais (~185 MB) com gltfpack `-si 0.010/0.006` + `riggar.py --textura-intacta --suavizar 0 --textura 2048/1024` (novo `--textura` no riggar: lado final da textura, limpeza do rosto já nessa resolução): alta ~49 mil triângulos/textura 2048 (feminina 2.327.568 bytes; masculino 2.666.488), leve ~30–34 mil/1024 (1.231.896/1.575.784) — 2,4–2,9x o atual, mesmo rig/clipes/morphs/limpeza de rosto/roupa travada, máscaras refeitas com medianas iguais. `public/` não foi tocado (backup dos atuais em `tripo/mais-pesado/backup-atual/` fora do repositório); comparativos atual × pesada (corpo/rosto/aceno) e Central local em `conceitos-visuais/personagem-tripo-mais-pesado/` fora do repositório, com `numeros-e-veredito.md`.
- Veredito das capturas: visivelmente menos torto (masculino: cabelo liso, risco da testa e linha do queixo somem, mãos cheias; feminina: triângulo do pescoço some, rosto nítido); à distância da Central a diferença é moderada. O aceno não muda: mão inteira, membrana manga↔túnica continua em lâmina. Zip pronto sem publicar em `tripo/mais-pesado/site-bible-quest-tripo-mais-pesado.zip` (dist publicado com os 8 arquivos trocados, Central conferida local); para adotar falta aprovação do Matheus, copiar GLBs/máscaras para `public/`, subir os tetos de `modelo-gerado.test.ts` (50 mil/34 mil triângulos, máscara 2048/1024) e deploy. Typecheck verde e `modelo-gerado.test.ts` 15/15 sobre os arquivos atuais.

## Personagens Tripo: aceno, rosto e roupa travada — 15/12/2026 (aguardando conferência)

- Matheus aprovou o par Tripo ("ficou muito bom"), mas viu deformação ao acenar e resíduos no rosto, e decidiu lançar logo com o personagem travado feminino/masculino exatamente como está, sem mudar roupa nesta versão (troca de roupa fica para atualização futura). Personalizar agora só muda nome e expressão; troca masculino/feminino continua nas Configurações mantendo nome/expressão/progresso; aparências salvas são normalizadas para o visual padrão (cores/dyes apagados) e a recompensa de item equipável ficou dormente para não prometer o que a versão não faz.
- Aceno/gestos: a máscara de saia lateral prendia mão/antebraço/manga ao quadril (esticamento medido x31-52 nos triângulos da mão). Novo membro do braço no modo Tripo de `riggar.py` (região + cor de pele + cilindro do eixo do braço, colete/bolsa fora), distribuição ombro/cotovelo/punho por altura, centro da saia preso ao quadril na Caminhada e amplitudes de cotovelo do Aceno/Comemoracao reduzidas. A mão/antebraço agora acompanham o gesto; limite honesto: a membrana fundida manga↔túnica ainda estica como tecido largo da manga no aceno/comemoração (malha de peça única do Tripo), sem a lâmina de antes.
- Rosto: limpeza pontual de textura (`limpar_rosto_tripo`) repinta resíduos escuros/azul-esverdeados do rosto/pescoço por inpainting local, protegendo olhos/sobrancelhas/boca/cabelo, sem suavizar nem achatar. Limite honesto: triângulo escuro no pescoço dela, risco fino na testa dele e linha do queixo são geometria/UV do modelo e persistem em zoom; tentativas de remap de UV pioraram e foram revertidas.
- Arquivos: feminina 963.956 bytes, leve 469.784 (10.779 triângulos); masculino 1.113.048, leve 614.856 (11.830). Comparativos antes/depois do aceno e do rosto e folha de gestos em `conceitos-visuais/personagem-tripo-gestos-rosto/` fora do repositório. Licença do Tripo gratuito segue incerta/pública/não-comercial: continua teste, não lançamento na Play sem resolver direitos ou voltar ao original.

## Personagens: par Tripo em TESTE — 15/12/2026 (aguardando conferência)

- Matheus gerou os dois personagens no Tripo a partir das referências de fundo branco e compartilhou os GLBs (~177/178 MB, ~4,96 milhões de triângulos e textura 4096 cada). Integrados **como teste, não como lançamento**: a licença do plano gratuito do Tripo é pública/não-comercial incerta, então este par não deve ir para a Play/loja sem resolver os direitos (ex.: regenerar em plano pago) ou voltar ao par original. O par original embelezado ficou em `tools/personagem/gerado/reserva/pre-tripo-2026-12-15/` com as MEDIANAS anteriores anotadas.
- Decimação com gltfpack (meshoptimizer) preservando UV/rosto: feminina alta 19.978 triângulos, leve 13.838; masculino alta 18.246, leve 13.310. Textura reduzida para JPEG 1024 (alta) / 512 (leve). Rig de 17 ossos, clipes Idle/Aceno/Comemoracao/Caminhada/Reacao e morphs de expressão pelo pipeline existente, com novo modo `--textura-intacta` em `riggar.py` (pesos do modo nativo sem o ajuste de cor do TRELLIS, que manchava o rosto do Tripo). Máscaras refeitas e MEDIANAS dos dois corpos remedidas em `src/character3d/gerado.ts`; identidade fixa e personalização de roupa/cores/acessórios preservadas.
- Arquivos: feminina 963.660 bytes, leve 566.524, máscaras 217.658/88.105; masculino 1.112.020 bytes, leve 684.020, máscaras 233.328/91.650. Capturas Central/Personalizar dos dois e folha print × original × Tripo em `conceitos-visuais/personagem-tripo-teste/` fora do repositório. Limites honestos: mãos mais escuras que o rosto (sombreamento assado da textura), resíduo fino no queixo/testa e a leve perde detalhe de cabelo de perto.
- Validação: typecheck verde; suíte completa 433 aprovados, 2 ignorados (36 arquivos, sem timeout desta vez); `build:site` verde com variáveis do Supabase; zip do dist conferido com os 8 arquivos novos dentro. Sem push/deploy; aguardando conferência do proprietário.

## Personagens: identidade fixa e cores de roupa limpas — 14/12/2026 (aguardando conferência)

- O proprietário achou muito feia a combinação salva dele no Personalizar (túnica marrom enlameada, manchas no rosto) e esclareceu: só há dois personagens, o masculino e o feminino da imagem-conceito, sem outra versão deles. Diagnóstico das cores: a repintura misturava metade do matiz original (túnica terra sobre o lilás enlameava), as máscaras tinham buracos (manga/barra lilás, sombra da testa classificada como faixa da cabeça, manga/barra como pele/colete/botas) e o bordado ficava rosado. Correções: repintura de tecido/couro em cor limpa absoluta com sombreamento só por luminância (pele/cabelo guardam um pouco do matiz), classificação das máscaras alargada e sem roubar texel da túnica, preenchimento espacial do tecido, bordado derivado da cor da túnica e MEDIANAS remedidas. Folhas de todas as 8 túnicas nos dois corpos e antes/depois da combinação dele em `conceitos-visuais/personagem-identidade-fixa/` fora do repositório.
- Identidade fixa: Personalizar mostra só o personagem escolhido e só muda nome, expressão, roupas, cores de roupa e acessórios (abas de corpo/pele/rosto/cabelo/barba e cores de cabelo/olhos removidas); criação continua escolhendo um dos dois; Configurações ganha a troca masculino/feminino mantendo nome, roupas e progresso. Aparências salvas antigas são normalizadas ao carregar e ao salvar (`identidadeFixa`), preservando roupa/acessórios/expressão.
- Validação: typecheck verde; suíte completa com o timeout intermitente conhecido do fluxo longo (isolado, 30/30) e demais testes verdes, incluindo novos testes de identidade fixa/troca; `build:site` verde com variáveis do Supabase. Sem push/deploy; zip pronto para publicar e conferência do proprietário no link.

## Personagens: embelezamento da textura original — 14/12/2026 (aguardando conferência)

- O proprietário achou o modelo original o mais fiel, mas menos bonito que a print-base. Diagnóstico: a textura-fonte 2048 projetada da print já era nítida e fiel; quem lavou/manchou foi a limpeza agressiva anterior. Novo passe reproduzível em `tools/personagem/gerado/embelezar_textura.py`: restaura a textura-fonte 2048, repinta só a faixa de borda das cartas do atlas (franja escura das emendas, olhos poupados), preenche o fundo/gutter e remove respingos escuros do corpo por inpainting pontual — sem suavizar pele nem achatar. Forma, rig, animações, expressões e personalização intactos; máscaras regeneradas e MEDIANAS remedidas para a repintura acompanhar as cores restauradas. Backup do estado anterior em `tools/personagem/gerado/reserva/pre-embelezamento-2026-12-14/`.
- Arquivos: feminino 1.157.968 bytes, leve 581.584, máscaras 280.433/105.674; masculino 1.244.236, leve 575.420, máscaras 286.100/109.100. Comparativos print × antes × depois (frente e zoom de rosto) em `conceitos-visuais/personagem-embelezado/` fora do repositório. Limites honestos: resíduo fino de emenda perto dos olhos da feminina, alguns respingos no colete/manga dela e costas/laterais seguem projetadas (mais fracas que a frente).
- Validação: typecheck verde; `modelo-gerado.test.ts` 15/15; `build:site` verde com variáveis do Supabase. Sem push/deploy; zip pronto para publicar e conferência do proprietário no link.

## Personagens: volta ao modelo original da print — 14/12/2026 (aguardando conferência)

- O proprietário preferiu o primeiro modelo gerado a partir da print (textura projetada, mais fiel/original, mesmo com os riscos/falhas) ao par TRELLIS Feminina A + Masculino B. Restaurados de `tools/personagem/gerado/reserva/` os GLBs alta/leve e máscaras dos dois corpos na versão da limpeza v2 (a última publicada antes da troca pelo TRELLIS), com as MEDIANAS correspondentes de volta em `src/character3d/gerado.ts`. Rig de 17 ossos, clipes, morphs de expressão/piscar, acessórios e personalização completa preservados; nenhuma opção normal cai no modelo antigo (suíte exaustiva verde). O par TRELLIS retirado ficou em `tools/personagem/gerado/reserva/femininaA-masculinoB/` com as MEDIANAS dele anotadas para uma eventual volta.
- Arquivos: feminino 1.074.544 bytes, leve 550.272, máscaras 257.047/94.806; masculino 1.147.564, leve 538.964, máscaras 253.197/94.963. Capturas Central dos dois (padrão e personalizados) em `conceitos-visuais/personagem-original-restaurado/` fora do repositório.
- Validação: typecheck verde; suíte completa 429 aprovados, 2 ignorados e o timeout intermitente conhecido do fluxo longo (isolado com o teste do modelo gerado, 44/44); `build:site` verde. Sem push/deploy/main/Play e sem aprovação visual final no link.

## Personagens: Feminina A + Masculino B do TRELLIS — 13/12/2026 (aguardando conferência)

- Novas variações geradas a pedido do proprietário, que delegou a escolha: integradas **Feminina A + Masculino B** (mais fiéis à print; masculino claramente melhor que o anterior). Pipeline `--nativo --suavizar 0` com ajustes: olhos da feminina castanhos quentes (eram claros/cinzentos), sombra tipo "barbinha" do queixo do masculino suavizada, rubor/faixa/bordado reforçados como antes. Rig de 17 ossos, clipes, morphs de expressão/piscar, máscaras e MEDIANAS remedidas; personalização completa sem cair no modelo antigo (suíte exaustiva verde), acessórios e qualidade leve preservados. Par anterior (Feminina 2 + Masculino 2) em `tools/personagem/gerado/reserva/variacoes2/`.
- Arquivos: feminino 593.104 bytes (8.843 triângulos), leve 308.872 (6.853); masculino 721.472 (9.970), leve 391.604 (7.539); máscaras refeitas. Capturas Central/Personalizar dos dois em `conceitos-visuais/personagem-femininaA-masculinoB/` fora do repositório.
- Validação: typecheck verde; suíte completa 429 aprovados, 2 ignorados e o timeout intermitente conhecido do fluxo longo (isolado, 29/29); `build:site` verde. Sem push/deploy/main/Play e sem aprovação visual final no link.

## Pentateuco parte 4: Deuteronômio em 7 fases — 12/12/2026 (aguardando revisão)

- Deuteronômio completo (capítulos 1–34) em 7 fases, fechando o Pentateuco: `dt-lembrar` (1–4), `dt-amar` (5–11, Dez Mandamentos e Shemá Dt 6:4–5), `dt-adoracao-justica` (12–16, festas e justiça), `dt-lideranca` (17–21, rei sob a lei e profeta prometido), `dt-comunidade` (22–26, cuidado com pobre/órfão/viúva/estrangeiro e primícias), `dt-escolha` (27–30, bênçãos/advertências com esperança e Dt 30:19) e `dt-despedida` (31–34, Josué sucessor, cântico, bênção e morte de Moisés no Nebo), com 42 perguntas referenciadas em `src/data/questions/deuteronomio.ts`, zonas 23–29 no mapa do mundo Êxodo e deserto (29 fases; baús após a 5ª, 10ª, 15ª, 20ª, 25ª e no fim), tema do Modo Livre "Amar e obedecer", conquistas de Deuteronômio e do Pentateuco completo, "Conhecedor" atualizado para 5 livros e Biblioteca enriquecida (lugar Monte Nebo; fichas de Moisés/Josué e planícies de Moabe). Advertências e juízos tratados com sobriedade, trechos curtos ARC 1911, narrativa sem falas inventadas e imagens em domínio público já catalogadas. Entrega local, sem push/deploy/main/Play e sem aprovação final; falta revisão textual/teológica/pedagógica do proprietário.

## Pentateuco parte 3: Números em 8 fases — 12/12/2026 (aguardando revisão)

- Números completo (capítulos 1–36) em 8 fases: `nm-censo` (1–6, com a bênção sacerdotal de Nm 6:24–26), `nm-partida` (7–12, nuvem/trombetas, maná e codornizes, Miriã), `nm-espias` (13–15, fé de Calebe e Josué), `nm-rebeliao` (16–20, Corá, vara de Arão, Meribá), `nm-serpente` (21), `nm-balaao` (22–25), `nm-nova-geracao` (26–30, segundo censo, filhas de Zelofeade, Josué sucessor) e `nm-portas-terra` (31–36, cidades de refúgio), com 48 perguntas referenciadas em `src/data/questions/numeros.ts`, zonas 15–22 no mapa do mundo Êxodo e deserto (22 fases; baús após a 5ª, 10ª, 15ª, 20ª e no fim), tema do Modo Livre "Jornada no deserto", conquista de Números, "Conhecedor" atualizado para 4 livros e fichas novas na Biblioteca (Calebe, Josué, Eleazar, Balaão, filhas de Zelofeade; lugares Cades-Barneia e planícies de Moabe). Murmuração, juízos e pragas tratados com sobriedade, trechos curtos ARC 1911, narrativa sem falas inventadas e imagens em domínio público já catalogadas. Entrega local, sem push/deploy/main/Play e sem aprovação final; falta revisão textual/teológica/pedagógica do proprietário.

## Personagens: variações 2 do TRELLIS integradas — 12/12/2026 (aguardando conferência)

- O proprietário não aprovou a primeira geração TRELLIS ("está feio") e aprovou gerar 2 variações de cada corpo, escolhendo **Feminina 2 + Masculino 2**. Integração local pelo pipeline `--nativo` (clarear, suavizar rubor, reforçar faixa/olhos/bordado), rig de 17 ossos, clipes, morphs de expressão/piscar, máscaras de personalização refeitas e MEDIANAS remedidas; personalização completa sem cair no modelo antigo, acessórios e qualidade leve preservados. Geração anterior em `tools/personagem/gerado/reserva/trellis-v1/`.
- Arquivos: feminino 631.316 bytes (9.914 triângulos), leve 329.812 (7.409), máscaras 135.405/44.978; masculino 768.140 (12.314), leve 434.248 (9.211), máscaras 134.731/46.994. Capturas Central/Personalizar dos dois em `conceitos-visuais/personagem-variacoes2/` fora do repositório.
- Validação: typecheck verde; suíte completa 430 aprovados, 2 ignorados (36 arquivos); `build:site` verde (dist 20.396.113 bytes). Sem push/deploy/main/Play e sem aprovação visual final no link.

## Pentateuco parte 2: Levítico em 7 fases — 12/12/2026 (aguardando revisão)

- Levítico completo (capítulos 1–27) em 7 fases temáticas: `lv-ofertas` (1–7), `lv-sacerdotes` (8–10), `lv-pureza` (11–15), `lv-expiacao` (16–17), `lv-santidade` (18–22, com Levítico 19:18), `lv-festas` (23–24) e `lv-jubileu` (25–27), com 42 perguntas referenciadas em `src/data/questions/levitico.ts`, zonas 8–14 no mapa do mundo Êxodo e deserto (baús recalculados: após a 5ª, a 10ª e no fim), tema do Modo Livre "Santidade e adoração", conquista de Levítico e fichas de Moisés/Arão atualizadas na Biblioteca. Sacrifícios, pureza e juízos tratados com sobriedade, trechos curtos ARC 1911, narrativa sem falas inventadas e imagens em domínio público já catalogadas. Entrega local, sem push/deploy/main/Play e sem aprovação final; falta revisão textual/teológica/pedagógica do proprietário.
- Validação: typecheck verde; testes de conteúdo/aventura/mapas/lançamento/regras/ARC verdes (101); suíte completa com 429 aprovados, 2 ignorados e o timeout intermitente conhecido do fluxo longo (isolado, 29/29); `build:site` verde (dist 20.662.289 bytes).

## Personagem feminina: troca pelo modelo TRELLIS (textura nativa) — 12/12/2026 (aguardando conferência)

- O proprietário aprovou a troca após comparar print × modelo projetado × TRELLIS: o novo não tem riscos e lado/costas são coerentes; o rosto é menos fiel à print. Entrega local, sem push/deploy/main/Play e sem aprovação final.
- `riggar.py --nativo`: ajuste de fidelidade em vez da limpeza da projetada (sombreamento assado levantado, cabelo/colete/botas aquecidos, rubor suavizado, faixa vinho e bordado reforçados, sobrancelhas/olhos vivos), normais difundidas, rig de 17 ossos + clipes + morphs reaplicados, skinning ajustado (sem "asa" braço↔saia), máscaras de personalização refeitas e MEDIANAS remedidas. Personalização completa e acessórios preservados; qualidade leve decimada.
- Arquivos: `gerado-feminino.glb` 795.760 bytes (15.003 triângulos), `-leve` 456.112 (10.977); máscaras 131.257/44.662. Modelo anterior guardado em `tools/personagem/gerado/reserva/` com instruções de volta. Masculino gerado no TRELLIS e integrado no mesmo dia (742.352 bytes, 11.632 triângulos; leve 420.296/8.942; máscaras 148.000/53.362), com o projetado dele também em `reserva/`.
- Capturas em `conceitos-visuais/personagem-trellis/` fora do repositório. Validação registrada na entrega ao proprietário.

## Pentateuco parte 1: ponte de Êxodo 21–40 — 12/12/2026 (aguardando revisão)

- Três fases novas fecham Êxodo: `ex-alianca-leis` (21–24), `ex-bezerro` (32–34) e `ex-tabernaculo` (25–31; 35–40), com 18 perguntas referenciadas em `src/data/questions/exodo-final.ts` e zonas 5–7 no mapa do mundo Êxodo. Trechos curtos ARC 1911, narrativa sem falas inventadas e temas sensíveis resumidos com sobriedade. Entrega local, sem push/deploy/main/Play e sem aprovação final; falta revisão textual/teológica/pedagógica do proprietário.
- Validação: typecheck verde; testes de conteúdo/ARC/mapas/aventura verdes; suíte completa com 428 aprovados, 2 ignorados e o timeout intermitente conhecido do fluxo longo (passa isolado); `build:site` verde.

## Login com Google opcional + save na nuvem (Supabase) — 12/12/2026 (aguardando configuração e conferência)

- Decisão do proprietário (12/12/2026): lançar com personagens novos, login Google e Pentateuco, tudo gratuito. Esta entrega é **local**: sem conta real criada, sem push/deploy/main/Play Console e **sem aprovação final**. Sem as variáveis do Supabase, o jogo segue como convidado e o botão de Google aparece indisponível.
- **Auth sem dependência nova** (`fetch` puro): OAuth + PKCE pelo Supabase Auth, retorno web pela página estática `public/auth/callback/` (o jogo usa HashRouter), sessão persistida com refresh, sair mantendo o jogo local. Android: permissão `INTERNET` (única), deep link `com.kzanntech.biblequest://auth-callback`, Google no navegador do sistema (Capacitor Browser) e retorno via `appUrlOpen`.
- **Banco** (`docs/supabase/login-google.sql`, idempotente): `player_saves` com perfil/personagem/progresso/preferências em jsonb (teto de 1 MB), RLS só do dono e função `delete_own_account()` (security definer, só authenticated) que apaga a própria conta em cascata. O `schema.sql` antigo virou referência futura com ponteiro para o novo.
- **Sincronização sem perder progresso:** ao entrar, busca a nuvem e mescla por união/máximos (XP, fases/estrelas/scores, conquistas, itens, baús, Biblioteca, histórico sem duplicar, streak/diário, quiz/livre/estatísticas); personagem em conflito usa o mais recente e guarda o outro em `previousCharacter`; faixa etária fica na mais restritiva. Alterações sincronizam com debounce; offline marca pendente e tenta depois. Apagar conta exige digitar APAGAR e apaga nuvem + conta + dados locais; página pública `public/apagar-conta/` para a exigência da Play.
- **Telas:** Entrar com Google + continuar como convidado (no celular o Google vem primeiro), Perfil com nome/e-mail da conta, estado de sincronização, sair e apagar conta; avisos de responsável para crianças. Privacidade (MD + página pública), textos da loja e declarações da Play atualizados para conta opcional, dados no Supabase, INTERNET e suporte **questbible01@gmail.com**. Guia gratuito um clique por vez em `docs/supabase/CONFIGURACAO_LOGIN_GOOGLE.md` (limites conferidos em 12/12/2026: Free pausa após 1 semana sem uso) e `.env.example` sem valores reais; fluxos de build leem as variáveis públicas do GitHub.
- **Validação:** typecheck verde; 17 testes novos com mocks (mesclagem/conflito, PKCE/sessão/refresh, push/pull, apagar conta, convidado sem configuração, telas); suíte completa 429 aprovados, 2 ignorados e 1 timeout intermitente do fluxo longo sob carga (isolado, ele passa); `build:site` (21.666.425 bytes, 132 arquivos), `build:previa` (21.644.533, 128) e `build:android` (21.611.903, 131) verdes, aviso conhecido de chunk >700 kB. Capturas Entrar/Perfil logado (conta mockada) em `conceitos-visuais/login-google/` fora do repositório. **Não testado com conta real**: falta o proprietário criar Supabase/Google Cloud, rodar o SQL, preencher as variáveis e testar entrar/sincronizar/sair/apagar, inclusive num aparelho Android.

## Limpeza visual/textura dos personagens gerados (riscos no rosto e detalhes) — 12/12/2026 (aguardando conferência)

- O proprietário viu o rosto "meio riscado" e pediu resolver também vários detalhes do personagem. Passe local, sem custo/conta, sem push/deploy/main/Play Console e **sem aprovação final**.
- **Causa medida:** atlas xatlas fragmentado (cobertura ~60-65%) com fundo quase preto entre cartas vazando no bilinear/mipmap e no JPEG com subamostragem de croma; projeção frontal manchando as laterais do rosto e discordando de cor nas costuras; malha "amassada" na escala do vértice (normais cruas divergentes + crateras côncavas) virando pontinhos escuros no sombreamento.
- **Correção na fonte reproduzível** (`tools/personagem/gerado/riggar.py` + `mascaras.py`, fontes 2048): inpainting total do fundo do atlas a partir do interior erodido das cartas, repintura de ilhas escuras isoladas e respingos no corpo, suavização da pele mascarada em pirâmide poupando olhos/sobrancelhas/boca, harmonização de emendas no corpo todo, JPEG 4:4:4, clamp no sampler, malha suavizada contra crateras/dobras e normais difundidas pela vizinhança. Runtime (`src/character3d/gerado.ts`): anisotropia 8 + mipmaps + clamp na textura e na repintura; máscaras com fundo preenchido e medianas remedidas.
- **Arquivos regenerados:** `gerado-feminino.glb` 992.092 bytes, `-leve` 536.176; `gerado-masculino.glb` 1.059.280, `-leve` 520.984 (textura 1024/512 mantida); máscaras 261.847/95.670 (feminino) e 267.207/100.293 (masculino). Rig, clipes, morphs de expressão/piscar, acessórios sobrepostos e personalização completa preservados e conferidos em captura antes/depois (rosto ampliado e corpo inteiro dos dois, detalhe, lado/costas, gesto/expressão, Central padrão/personalizada e Personalizar) em `conceitos-visuais/personagem-gerado-limpeza/` fora do repositório.
- Validação: typecheck verde; suíte completa 413 aprovados e 2 ignorados (35 arquivos); `build:site` verde (dist 21.624.056 bytes, 127 arquivos), aviso conhecido de chunk >700 kB. Resíduo honesto: manchas finas ainda visíveis de muito perto na manga/túnica feminina e gola/pescoço, resíduo fino da emenda central do rosto masculino em ampliação extrema e lado/costas ainda os da projeção (lateral feminina mais fraca). Sem aprovação final, nada publicado.

## Acessórios, barba, cabelos e olhos no modelo gerado + auditoria do Personalizar — 12/12/2026 (aguardando conferência)

- O proprietário conferiu a personalização com a personagem salva dele (feminina com cajado, sem bolsa) e ela ainda aparecia no modelo antigo/procedural, com aviso de "modelo personalizável"; pediu corrigir e procurar outros erros equivalentes. Implementado localmente, sem custo/conta, sem push/deploy/main/Play Console e **sem aprovação final**.
- **Nenhuma opção normal do Personalizar cai mais no modelo antigo** (dois corpos): acessórios (cajado, pergaminho, lamparina, cesto, odre, lenço, colar, louros) são objetos 3D separados presos ao esqueleto do gerado (`src/character3d/geradoExtras.ts`, geometria procedural reaproveitada; cajado vertical/apoiado, chama da lamparina animada); barba curta/cheia e estilos de cabelo fora da forma da print são sobreposições recortadas para não cobrir o rosto; cor livre dos olhos repinta a íris na textura. Sem bolsa (ou com odre), a bolsa/alça fundidas encolhem por região espacial da máscara. Regra em `src/data/character/modeloGerado.ts` (`modeloEmUso='gerado-personalizacao-completa'`); aviso do guarda-roupa reescrito. Só corpo incompatível com a base (a tela não produz) ou falha de carga do GLB/máscara usa o procedural de reserva; sem WebGL segue o 2D.
- **Auditoria:** teste exaustivo novo percorre pele, rosto, expressão, cabelo, cor do cabelo, barba, todos os itens (túnica/manto/cinto/calçado/acessórios), tingimentos e cores livres nos dois corpos garantindo o gerado; capturas do caso da print antes/depois (Personalizar e Central), acessórios principais e cabelos/barba/olhos nos dois corpos e combinação "difícil" (tudo que antes derrubava junto) na Central, Personalizar, miniaturas e retrato HUD, em `conceitos-visuais/personagem-gerado-acessorios/` fora do repositório. Central, guarda-roupa, miniaturas, retrato HUD e destaques usam a mesma montagem (`montar()`).
- Limites honestos: sobreposições de cabelo/barba/lenço são aproximações (forma procedural sobre a cabeça da print; tranças fundidas podem restar nas laterais); resíduo fino da alça/bolsa encolhidas pode aparecer de perto; pergaminho/lamparina ficam junto à mão em repouso (sem pose de carregar própria); manto/calçado seguem forma da print recolorida. Validação: typecheck verde; suíte completa 413 aprovados e 2 ignorados (35 arquivos; uma rodada sob carga teve 1 timeout intermitente e a repetição passou inteira); `build:site` verde (dist 21.683.742 bytes, 127 arquivos) e `build:previa` verde (dist 21.664.132 bytes, 126 arquivos), aviso conhecido de chunk >700 kB. Sem aprovação final, nada publicado.

## Correções restantes dos personagens gerados sem custo: personalização, expressões, manga/emenda — 11/12/2026 (aguardando conferência)

- O proprietário escolheu "arrumar tudo que der sem custo" nos personagens gerados da print. Implementado localmente, sem conta paga, sem push/deploy/main/Play Console e **sem aprovação final**.
- **Personalização no modelo gerado** (não derruba mais para o procedural): repintura da textura por região com máscaras geradas por `tools/personagem/gerado/mascaras.py` (posição 3D interpolada no UV + cor), ancorada na opção padrão de cada região — o visual padrão continua a print intacta e as outras opções deslocam a cor preservando o sombreamento. Cobertos nos dois corpos: 6 tons de pele, 6 cores de cabelo + cor livre, estilos de cabelo da print (feminino longo/trança; masculino curto/médio/cacheado), 8 túnicas (listras/barra pintadas), 8 tingimentos e cores livres, 8 mantos como colete recolorido, 5 cintos/faixa, 5 calçados recolorindo as botas, cor do couro (botas + bolsa), bolsa, rosto e expressão. Continuam no procedural (forma diferente): barba, outros estilos de cabelo, acessórios além da bolsa, tirar a bolsa no feminino e cor dos olhos. Matriz testada em `src/data/character/modeloGerado.ts`; aviso do guarda-roupa atualizado nos dois estados; miniaturas coerentes (cache de texturas repintadas).
- **Expressões mais legíveis:** morphs ampliados em `riggar.py` (cantos da boca, bochechas, olhos que sorriem, sobrancelhas/olhos da surpresa, piscar) + boca pintada por expressão na textura (arco do sorriso, boca aberta no Alegre, "o" na Curiosa).
- **Manga/emenda:** pesos de skinning suavizados pela vizinhança; mão/antebraço (tinha até ~70% de peso no quadril) e barra da manga seguindo cotovelo/punho; membrana braço↔saia acompanhando o braço; ombro/cotovelo dos gestos rebalanceados sem regredir o braço aprovado; cura de emenda estendida ao corpo todo onde um lado amostra o fundo do atlas + dilatação (padding) da textura. GLBs regenerados (feminino 1.013.784/-leve 531.016 bytes; masculino 1.064.080/-leve 513.348) e 4 máscaras novas (~771 KB no total, baixadas só com cor fora do padrão).
- **Textura lado/costas:** nova tentativa gratuita sem conta no Space do Stable Fast 3D (textura nativa) em 11/12/2026 estourou o tempo de leitura, como as rotas já tentadas no mesmo dia (Hunyuan3D-2.1/TRELLIS/InstantMesh em cota anônima esgotada ou erro do Space); não foi forçado nem criada conta. Lateral/costas seguem as da projeção, com emenda reduzida pelo padding.
- Capturas reais em `conceitos-visuais/personagem-gerado-falhas/` fora do repositório (Central personalizada gerada dos dois corpos + procedural de contraste, Personalizar com opções de túnica/cabelo/cores, folha de expressões antes/depois, folha de gestos antes/depois, vistas frente/lado/costas). Validação: typecheck verde; suíte completa 412 aprovados e 2 ignorados (35 arquivos); `build:site` verde (dist 21.680.224 bytes, 127 arquivos) e `build:previa` verde (dist 21.660.634 bytes, 126 arquivos), aviso conhecido de chunk >700 kB. Limites honestos: manto é colete recolorido e calçado são as botas recoloridas (forma da print); repintura pode falhar fino em sombra/bordado/lateral; no feminino a comemoração ainda levanta a membrana vestido↔mão; expressão sem boca aberta de verdade/dentes. Sem aprovação final, nada publicado.

## Expressões, piscar e rosto no modelo gerado + emenda do rosto — 11/12/2026 (aguardando conferência)

- O proprietário aprovou o braço corrigido e pediu as expressões que faltavam; com a print da tela Personalizar, esclareceu: opções de **Rosto** (Suave/Sobrancelhas marcantes/Sardas) e **Expressão** (Serena/Sorriso/Alegre/Curiosa) do guarda-roupa, cujas miniaturas escolhidas mostravam o rosto do modelo gerado "rachado" (emenda vertical no meio) e as demais o procedural antigo.
- **Expressões no gerado:** morph targets esparsos gerados por região do rosto em `tools/personagem/gerado/riggar.py` (`Piscar`, `Sorriso`, `Alegria`, `Surpresa`, `Tristeza` — olhos/sobrancelhas/boca pintados se movem com a malha), gravados nos 4 GLBs regenerados (`gerado-feminino.glb` 992.800 bytes, `-leve` 531.684; `gerado-masculino.glb` 1.030.344, `-leve` 511.924). Runtime (`src/character3d/gerado.ts`): piscar automático, expressão de repouso escolhida valendo no gerado, poses mandando no rosto como no procedural (comemoração = alegria, reação = surpresa, aceno/caminhada = sorriso), troca ao vivo no guarda-roupa via `recolorir()`.
- **Rosto no gerado:** Sobrancelhas marcantes e Sardas pintadas na cópia da textura pelos UVs da região (sem tocar o GLB em cache). Expressão e rosto **não derrubam mais** para o procedural (`src/data/character/modeloGerado.ts`); roupa/cabelo/cor/pele fora do padrão continuam no procedural, e o aviso do guarda-roupa foi atualizado.
- **Emenda do rosto:** normais igualadas nos vértices duplicados da costura do atlas + cura da textura ao longo das arestas de costura do rosto (pinta com a cor do lado bom); enquadramento de rosto/retrato do gerado aberto (miniaturas não cortam mais o queixo). Miniaturas de Rosto/Expressão agora são todas do modelo gerado, coerentes.
- Capturas em `conceitos-visuais/personagem-gerado-expressoes/` fora do repositório (Personalizar feminino/masculino, Central por expressão/rosto, sequência do piscar, folhas de contato). Validação: typecheck verde; suíte completa 409 aprovados e 2 ignorados (35 arquivos); `build:site` verde (dist 20.849.864 bytes, 123 arquivos) e `build:previa` verde (20.830.263 bytes, 122 arquivos). Limites honestos: expressões são deformação da malha fundida (sem boca aberta de verdade/dentes), resíduo fino da emenda ainda pode aparecer de muito perto no nariz/queixo, e Tristeza existe como morph mas não tem opção no guarda-roupa (só as 4 expressões atuais). Sem aprovação final, nada publicado.

## Correção do braço torto nos modelos gerados — 11/12/2026 (aguardando conferência)

- O proprietário apontou o braço esquerdo "meio tortinho" na Central (feminino e masculino). Diagnóstico: no clipe `Aceno` o cotovelo dobrava para o lado errado (ombro 1,30 rad + cotovelo −1,05 rad deixava o antebraço pendurado com o cotovelo espetado para fora — o aceno inicial da Central); a `Comemoracao` tinha o mesmo sinal trocado nos dois braços e a `Reacao` escondia a mão. Além disso, a mão estava presa ao osso do quadril no skinning (56–62% do peso), sem acompanhar o braço.
- Correção só em `tools/personagem/gerado/riggar.py` e nos 4 GLBs regenerados (`gerado-feminino.glb` 942.172 bytes, `-leve` 489.064; `gerado-masculino.glb` 883.552, `-leve` 429.736): gestos refeitos com cotovelo dobrado natural (manga para baixo, antebraço erguido ao lado da cabeça no aceno; os dois na comemoração; Idle simétrico; Caminhada com cotovelos levemente flexionados; Reacao mais suave), máscara de pele do antebraço/mão pela cor da textura seguindo cotovelo/punho, manga seguindo o ombro, lateral da saia presa ao quadril (sem arrastar bolsa) e máscaras suavizadas pela vizinhança da malha. Comportamento padrão-gerado/personalizado-procedural e resto aprovado intactos; nada publicado.
- Validação: typecheck verde; suíte completa 408 aprovados e 2 ignorados (35 arquivos); `build:site` verde. Capturas antes/depois de todos os clipes e da Central em `conceitos-visuais/personagem-gerado-central/braco-*` fora do repositório. Limite honesto: de perto ainda há deformação sob a manga nos gestos (malha fundida); sem aprovação final.

## Masculino gerado da print rigado e integrado — 11/12/2026 (aguardando conferência)

- O par masculino gerado (`masculino-gerado-texturizado.glb`) foi rigado com o mesmo `tools/personagem/gerado/riggar.py` e as mesmas constantes de proporções do feminino, sem ajuste (proporções medidas próximas; conferido em captura): `public/models/personagem/gerado-masculino.glb` (882.364 bytes, 20 mil triângulos, textura JPEG 1024) e `gerado-masculino-leve.glb` (428.548 bytes, 11.401 triângulos, textura JPEG 512). Nenhum código de runtime mudou — a integração já procurava esses nomes; só um comentário desatualizado em `src/data/character/modeloGerado.ts` foi corrigido. Nada publicado (sem push/deploy/main/Play Console).
- Comportamento: o masculino no visual padrão exato agora usa o modelo gerado (Central, retrato do HUD, guarda-roupa e miniaturas), igual ao feminino; qualquer personalização continua caindo no procedural. Capturas WebGL reais (Chromium/SwiftShader, perfil semeado) em `conceitos-visuais/personagem-gerado-central/` fora do repositório: Central masculina gerada (mobile/desktop/sem HUD/leve/aceno), feminina mobile recapturada e comparativo lado a lado feminino × masculino — rosto reconhecível, mesma escala da feminina, retrato do HUD correto e aceno funcionando, com a deformação de manga conhecida da malha fundida.
- Validação: typecheck verde; suíte completa 408 aprovados e 2 ignorados (35 arquivos; testes do GLB masculino ativados); `build:site` verde (dist 20.520.470 bytes, 123 arquivos) e `build:previa` verde (dist 20.500.869 bytes, 122 arquivos), aviso conhecido de chunk >700 kB. Limites: peça única sem troca de roupa/cabelo/cor, sem piscar/expressão/dedos, textura lateral/costas mais fraca e emenda fina no rosto, deformação de manga/saia nos gestos e declaração de recursos de IA da Play a rever antes de qualquer envio. Sem aprovação final.

## Modelo gerado da print rigado e integrado (reversível) — 11/12/2026 (aguardando conferência)

- Personagem feminina gerada a partir da imagem-conceito (peça única, 20 mil triângulos) ganhou rig simples reproduzível (`tools/personagem/gerado/riggar.py`: 17 ossos, skinning por regiões, clipes Idle/Aceno/Comemoracao/Caminhada/Reacao) e entrou no jogo de forma reversível: `gerado-feminino.glb` (940.984 bytes, textura 1024) e `gerado-feminino-leve.glb` (487.876 bytes, 13.184 triângulos, textura 512) em `public/models/personagem/`. Nada publicado (sem push/deploy/main/Play Console).
- Comportamento exato: só o visual padrão exato da base usa o modelo gerado (Central, destaques, guarda-roupa, retrato do HUD e miniaturas, via o mesmo `montar()`); qualquer personalização — pele, rosto, cabelo/barba, corpo, itens fora dos iniciais, tingimento, cor livre (incl. olhos) ou expressão — cai no personagem procedural atual, que reflete a escolha; restaurar o padrão volta ao gerado e o guarda-roupa avisa isso em texto. Regra em `src/data/character/modeloGerado.ts`, testes em `src/test/modelo-gerado.test.ts`. Fallback 2D, qualidade leve, retrato do HUD e redução de movimento preservados; UI/Central aprovadas intactas além do aviso.
- Masculino gerado ainda não existe (só a imagem de referência): a integração já está pronta para os dois corpos — basta gerar os GLB com o script para `gerado-masculino.glb`/`-leve` (passo exato em `tools/personagem/gerado/README.md`); enquanto isso o masculino padrão cai no procedural sem erro.
- Validação: typecheck verde; suíte completa 406 aprovados e 4 ignorados (35 arquivos); `build:site` verde (dist 19.209.558 bytes, 121 arquivos) e `build:previa` verde (dist 19.189.957 bytes, 120 arquivos). Capturas WebGL reais em `conceitos-visuais/personagem-gerado-central/` fora do repositório. Limites: peça única sem troca de roupa/cabelo/cor, sem piscar/expressão/dedos, textura lateral/costas mais fraca, deformação de manga/saia nos gestos e declaração de recursos de IA da Play a rever antes de qualquer envio. Sem aprovação final.

## Rodada extra de correção nos personagens — 11/12/2026 (aguardando conferência)

- Correção dos quatro desvios do passe v2, só nos personagens feminino/masculino; acampamento/UI/site intactos e nada publicado. Rosto oval mais estreito, de bochechas cheias e queixo curto arredondado (sai o triangular pontudo), testa menor com linha do cabelo mais baixa; faixa virou três cordões trançados vinho arqueados sobre o cabelo (baixa na testa, alta nas laterais), sem a barra horizontal reta; olhos maiores, mais baixos e afastados, com íris castanha maior; pele clareada/neutralizada mantendo o calor, sem o laranja/sombreado excessivo na luz da Central.
- Personalização, piscar/expressões, animações, qualidade leve e fallback 2D preservados. Validação: typecheck verde; suíte completa 398 aprovados, 2 ignorados (34 arquivos); `build:previa` e `build:site` verdes (site: dist 17.763.772 bytes, 119 arquivos). Capturas finais recapturadas em `conceitos-visuais/personagem-print-v2/` com comparativo print × novo. Sem aprovação final: ainda não iguala 100% a imagem gerada (pele um pouco pálida na sombra da Central, cabelo mais “capacete” que o da print).

## Novo passe visual só nos personagens (feminino e masculino) — 11/12/2026 (aguardando conferência)

- O proprietário rejeitou o personagem duas vezes (olhos de boneca, rosto esfera pálida, cabelo casca lisa) e pediu de novo igual à print-conceito, nos dois corpos. Acampamento/UI/site/layout aprovados não foram alterados; nada foi publicado.
- Rosto refeito com decalques pintados em alta resolução sobre retalhos curvos: olho amendoado oval castanho com degradê mel, pupila menor, dois brilhos, linha de cílios grossa e curvada e branco quente nos cantos (atlas aberto/meio/fechado para piscar); sobrancelha pintada fio a fio; boca pintada em três expressões. Pele com textura 2048×1024 modelada (bochechas rosadas difusas, sardas sutis, sombra de órbita/mandíbula), tom quente sem clarear, cabeça mais larga/redonda e maior, nariz pequeno integrado.
- Cabelo com risca central, mechas frontais varridas e laterais emoldurando o rosto (também no curto e nas tranças), tranças grossas mais curtas, faixa vinho trançada mais estreita e inclinada; colete taupe mais curto, bolsa transversal menor e mais frontal, bordado dourado tonal, botas menos plataforma. Masculino no mesmo acabamento.
- Personalização preservada (bases, tons de pele, rosto, cabelo/barba, itens equipados, cores livres incluindo olhos, expressões), animações do rig, piscar, qualidade leve, recolorir ao vivo e fallback 2D coerente. Nenhum asset novo: tudo desenhado proceduralmente em canvas; a imagem-conceito não foi embutida.
- Validação: typecheck verde; suíte completa 398 aprovados, 2 ignorados (34 arquivos); `npm run build:site` verde (dist 17.763.196 bytes, 119 arquivos, aviso conhecido de chunk >700 kB). Capturas WebGL reais (Chromium/SwiftShader, perfil semeado) em `conceitos-visuais/personagem-print-v2/` fora do repositório, com comparativo print × novo. Sem aprovação final: o procedural ainda não iguala 100% a imagem gerada.

## Personagem refeito no acabamento da print (feminino e masculino) — 09/12/2026 (aguardando conferência)

- O proprietário aprovou o resto (“o resto está ótimo”) e rejeitou só o personagem do GLB; pediu o personagem igual ao da print, nos dois corpos. Acampamento/UI/site não foram alterados nesta fase.
- `montar()` volta ao personagem de geometria própria refinado (`modeloEmUso='procedural'`): olhos bem maiores e brilhantes, pele mais clara/quente, cabelo liso volumoso sem mechas espetadas, faixa vinha larga sobre o cabelo, tranças grossas (feminino), colete bege, bolsa transversal maior e escala um pouco maior na Central. Masculino no mesmo acabamento (cabelo curto volumoso, faixa, roupa equivalente).
- Personalização, animações do rig, piscar/expressões, qualidade leve e fallback 2D preservados. GLB do personagem não é mais carregado; GLB do acampamento segue na qualidade alta.
- Validação: typecheck verde; 398 testes aprovados, 2 ignorados; capturas WebGL reais dos dois corpos (Central e sem HUD, 4 rodadas) em `conceitos-visuais/personagem-print/` fora do repositório. Sem aprovação final: ainda não iguala 100% a imagem gerada.

## Passe de fidelidade visual com modelos 3D reais (GLB) — 09/12/2026 (versão 1.0.0, sem mudança de versão; aguardando conferência)

- O proprietário corrigiu que o visual ainda não estava 100% igual à imagem-conceito e escolheu “Fazer com modelos 3D de verdade”, sem cenário pré-renderizado e sem embutir a imagem como asset. Sem aprovação final registrada.
- Personagem: os quatro GLB modulares foram transformados por `tools/personagem/fidelidade/` para cabeça grande/corpo pequeno, faixa vinho, colete bege, tranças frontais, bolsa transversal e botas, preservando peças nomeadas, materiais, esqueleto, animações, morphs e personalização. Runtime carrega GLB em alta/leve com fallback procedural/2D.
- Acampamento: novos GLB em `public/models/acampamento/` (tenda, mesa Biblioteca, quadro, baú, fogueira, pinheiro e barril), gerados por `tools/acampamento/`, carregados na qualidade alta com fallback procedural na leve/falha.
- Central na composição da referência: navegação acima das ações, HUD/Missões/plaquinhas refinados e retrato com fallback 2D/enquadramento de rosto.
- Validação: typecheck verde; 398 testes aprovados e 2 ignorados (34 arquivos); `build:previa` 17.795.750 bytes/118 arquivos; `build:site` 17.815.344 bytes/119 arquivos; capturas WebGL reais conferidas fora do repositório em `conceitos-visuais/fidelidade-conceito/`.
- Limites: não iguala 100% o acabamento da imagem gerada; personagem é deformação do modelo modular e props são geometria por script. Binários GLB não vão por snapshot de texto do GitHub — exigem commit Git normal/upload binário ou regeneração pelos scripts; Cloudflare inclui os GLB no build.

## Site público de apresentação jogável — 09/12/2026 (versão 1.0.0, sem mudança de versão; modo `site`, aguardando deployment/conferência)

- Novo modo de build `site` (`npm run build:site`, constante `__SITE__`): só nele a raiz abre a página pública de apresentação em pt-BR, no visual pergaminho/madeira do redesign, com hero e personagem 3D procedural reaproveitado (personagem salvo ou preset original), botão **Jogar agora** para o fluxo atual do jogo, seções dos modos História e Quiz, como funciona/personagem personalizável, galeria com imagens existentes, aviso de app Android em breve sem link falso de loja, contato `questbible01@gmail.com`, rodapé Kzann Tech e link para a Política de Privacidade existente. Metadados Open Graph/Twitter básicos só no HTML do modo `site`.
- Arquitetura segura: builds padrão, prévia e Android mantêm a entrada atual do jogo e não incluem o chunk/CSS do site (conferido nos quatro builds); HashRouter, armazenamento, progresso, rotas, ids, conteúdo, acessibilidade, alto contraste e redução de movimento preservados. Nenhum binário novo e sem embutir a imagem-conceito.
- Cloudflare Pages: projeto `bible-quest` (`https://bible-quest-8ja.pages.dev/`) aguardando o primeiro deployment; comando de build `npm run build:site`, saída `dist`. Sem aprovação final do proprietário registrada para o site.
- Validação verde: typecheck; suíte completa com 394 testes aprovados e 2 ignorados (34 arquivos, incluindo `src/test/site.test.tsx`); builds `build`, `build:previa`, `build:android` e `build:site` verdes (aviso já conhecido de chunk acima de 700 kB). `dist` do site: 17.543.550 bytes (16,73 MiB), 112 arquivos. Capturas mobile (412×915) e desktop (1440×900) da página inicial e do clique em **Jogar agora** conferidas fora do repositório em `conceitos-visuais/site-apresentacao/` (personagem em WebGL, sem rolagem lateral).

## Redesign visual 1.0 — personagem novo procedural — 09/12/2026 (versão 1.0.0, sem mudança de versão; prévia em /previa/)

- Fase seguinte à alteração completa abaixo: o personagem passa a ser **100% procedural** e é a fonte principal do visual. `montar()` sempre usa `buildCharacter` (qualidades alta/leve) e `modeloEmUso = 'procedural'`; **nenhum GLB é mais carregado em runtime**. Os arquivos GLB legados continuam no repositório e são copiados de `public/` para `dist/models/personagem/` a cada build — removê-los é decisão separada. Com isso cai o limite registrado na entrada abaixo (rosto/proporções presos ao GLB).
- Personagem novo (`src/character3d/runtime.ts`, `rig.ts`, `anatomy.ts`, `clothing.ts`, `hair.ts`, `accessories.ts`, `textures.ts`, `stage.ts`, `acampamento.ts`): cabeça grande (~32% da altura), olhos grandes com brilho/cílios, bochechas, cabelo volumoso, tranças duplas no estilo `tranca`, túnica com bordado dourado, colete curto, faixa vinho/dourada, botas chunky e bolsa transversal quando equipada. Colete some com manto equipado; faixa some com lenço, louros ou capuz. ~80–91 mil triângulos na qualidade alta, ~36–42 mil na leve.
- Personalização completa preservada: bases, pele, rosto, cabelo/barba, itens equipados, tingimentos e cores livres (incl. olhos/expressão), animações, piscar, expressões e recolorir ao vivo. `Character2D` chibi consistente, retrato do HUD maior e criação/guarda-roupa/mapas/recompensas/perfil/conquistas/quiz emoldurados e contidos.
- Validação verde: typecheck; suíte completa com 391 testes aprovados e 2 ignorados (33 arquivos); `npm run build:previa` com `dist` de 17.523.949 bytes (16,71 MiB), 111 arquivos e o aviso já conhecido de chunk acima de 700 kB. Capturas mobile (412×915) e desktop (1440×900) de Central, guarda-roupa, mapas de História e Quiz, pergunta e Biblioteca conferidas (sem rolagem lateral; WebGL2 na Central e no guarda-roupa, demais telas em DOM/2D), guardadas fora do repositório em `conceitos-visuais/personagem-novo/`.
- Limites restantes: acabamento procedural não iguala o da imagem gerada de referência; qualidade alta com ~80–91 mil triângulos pede medição em aparelho modesto; e falta a conferência visual final do proprietário na prévia do aparelho — ele aprovou a prévia anterior e pediu igual à imagem, o que não é aprovação final desta fase. Site oficial, testadores e Play Console sem mudança.

## Redesign visual 1.0 — alteração completa para prévia — 09/12/2026 (versão 1.0.0, sem mudança de versão; prévia em /previa/)

- Depois de ver a primeira fatia e achar que parecia a mesma coisa, o proprietário pediu a alteração toda de uma vez, igual à imagem-conceito da Central, para visualizar no link da prévia. Esta entrada registra essa alteração completa; ela aguarda a visualização/aprovação dele e não foi publicada no site oficial nem enviada aos testadores.
- Central recomposta na referência: câmera diurna com horizonte alto, personagem em destaque, tenda listrada, fogueira, mesa da Biblioteca com livros/pergaminhos, placa do Desafio diário, baú de Recompensas, pinheiros, colinas, montanhas, caminho e grama — tudo em geometria/materiais procedurais, sem asset binário novo e sem usar a imagem-conceito como tela. HUD grande em pergaminho, Missões em pergaminho enrolado, rótulos em plaquinhas de madeira, ações História/Continuar/Quiz grandes e navegação inferior em madeira; o cenário 2D de reserva segue a mesma composição.
- Personagem: iluminação/enquadramento mais próximos e quentes, materiais e cores mais ricos, bordado central dourado na túnica, faixa tecida de testa procedural e versão 2D refeita no mesmo estilo, preservando personalização, itens, animações e versões leve/2D. Limite registrado no plano: rosto, olhos e proporções são do GLB atual (olhos pintados na textura, corpo em peça única); igualar o rosto da imagem-conceito exige modelo 3D novo.
- Jogo todo no mesmo sistema: boas-vindas/identificação/criação/guarda-roupa, mapas de História e Quiz, fase/cena/perguntas/resultado/recompensas, Biblioteca, Perfil, Conquistas, Diário, Estatísticas, configurações e telas de apoio em pergaminho/madeira tátil, História verde, Quiz azul e Continuar laranja.
- Conteúdo bíblico, regras, progresso, ids, rotas, permissões, offline, foco, alto contraste, redução de movimento e áreas de toque preservados. Nenhuma biblioteca ou textura grande nova.

## Contexto completo do projeto — 07/12/2026 (versão 1.0.0, sem mudança de versão)

- Novo `docs/CONTEXTO_DO_PROJETO.md`: o que é o jogo, tecnologias, comandos, os três modos de build, pastas, rotas, dados do jogador, regras editoriais, aplicativo Android, fluxos do GitHub Actions, branches, testes e a lista do que falta fazer (lançamento na Google Play e planos seguintes). Feito para que pessoas e assistentes de IA continuem o trabalho.
- Ligado no topo de `docs/README.md` e no cabeçalho do `README.md`. Nenhum código do jogo foi alterado.

## Arrumação para o lançamento — 04/12/2026 (versão 1.0.0, sem mudança de versão; branch claude/arrumacao)

- Novo roteiro em linguagem simples: `docs/lancamento/COMO_LANCAR.md`, da conta de desenvolvedor até a loja, com quem faz cada passo.
- `docs/README.md`: o lançamento na Google Play aparece primeiro; os planos, auditorias e relatórios antigos ficam em "Histórico técnico".
- `docs/lancamento/PAGINA_DA_LOJA.md`: os materiais gráficos apontam para os arquivos prontos em `google-play/`.
- `README.md`: cabeçalho e seção do aplicativo Android atualizados para a 1.0.0.
- Inclui os recursos visuais da Google Play (PR #3) e a política de privacidade (PR #2), para levar tudo ao `main` num único PR. Nenhum código do jogo foi alterado.

## Recursos visuais da Google Play — 01/12/2026 (versão 1.0.0, sem mudança de versão; branch claude/google-play-recursos)

- `docs/lancamento/google-play/`: ícone 512 × 512 (RGBA, do SVG oficial), imagem de destaque 1024 × 500 (mapa do Éden, personagem feminina do modelo 3D final, título em Cinzel) e 7 capturas reais do APK 1.0.0 num emulador Android 16 de 1080 × 1920, com a jogadora criada pela interface do jogo.
- Fluxo `.github/workflows/capturas-google-play.yml` e ferramentas em `tools/google-play/` (fora do jogo).
- Relatório: `docs/relatorios/RECURSOS_GOOGLE_PLAY.md` e `.pdf`. Nenhum código do jogo foi alterado.
- 03/12/2026: o relatório passa a informar a diferença real da branch, de 31 arquivos (antes dizia 17), incluindo `README.md` e `CHANGELOG.md`.

## Link da Política de Privacidade no jogo, e-mail de suporte e publicação oficial preparada — 01/12/2026 (versão 1.0.0, sem mudança de versão)

- **Tela Sobre** (seção "Privacidade e segurança"): link visível "Política de Privacidade completa" para `https://theuzxl13-oss.github.io/Bible-Quest/privacidade/`. No Android, abre no navegador do aparelho, como os demais links externos. É a única mudança no jogo.
- **E-mail de suporte** `rmejssjemr@gmail.com`, informado pelo proprietário, incluído na política (seção Contato e rodapé), na versão em texto e na página da loja (`PAGINA_DA_LOJA.md`).
- **Publicação oficial preparada:** a página já fica em `public/privacidade/`, então todo build do site a inclui. O `deploy.yml` passa a exigir `dist/privacidade/index.html` antes de publicar. Simulação de um `main` com só a página: os 106 arquivos atuais ficaram idênticos ao site no ar, mais `privacidade/index.html`. O merge aguarda a decisão do proprietário.
- **Testes:**
  - `android.test.tsx`: o link aparece na tela Sobre e abre o endereço pelo navegador do sistema;
  - `privacidade.test.ts`: e-mail oficial único, link no jogo e exigência no `deploy.yml`;
  - verificação no emulador (`verificar-no-emulador.cjs`): toca no link e confere o navegador e o endereço.

## Política de Privacidade do aplicativo Android — 01/12/2026 (versão 1.0.0, sem mudança de versão)

- Nova página pública `public/privacidade/index.html`, publicada em `https://theuzxl13-oss.github.io/Bible-Quest/privacidade/`:
  - escrita a partir do código: o manifesto não declara permissões; as dependências são só React, Three.js, Capacitor e fontes; o pacote Android não tem Supabase nem chamadas de rede; o único link externo leva ao Wikimedia Commons; a exportação usa a área de transferência; e o Android faz cópia de segurança (`allowBackup`);
  - traz os dados guardados no aparelho, o que não é coletado, crianças e LGPD, direitos (com os nomes reais dos botões), segurança e retenção, recursos futuros (separados do que existe na 1.0.0) e contato pelo e-mail de suporte da página da Google Play (nenhum e-mail ou endereço inventado);
  - página estática, responsiva, com tema claro e escuro, sem scripts nem recursos externos; axe-core (WCAG 2 A/AA e boas práticas) sem violações no celular e no computador.
- `pages-previa.yml` passa a publicar também `/privacidade/`, sem tocar nos arquivos do site oficial (conferidos byte a byte, com `/previa/` e `/privacidade/` fora da comparação); depois de publicar, confere a página no ar.
- `src/test/privacidade.test.ts` (14 testes): a política confere com o manifesto, as dependências, o Capacitor, os dados guardados e os botões do Perfil.
- `docs/lancamento/POLITICA_DE_PRIVACIDADE.md` passa a ser a versão em texto da página.
- O jogo não mudou.

## Assinatura Android do AAB de lançamento — 01/12/2026 (versão 1.0.0, sem mudança de versão)

- `android-lancamento.yml` com as correções C1–C7 de `docs/relatorios/AUDITORIA_ASSINATURA_ANDROID_1_0_0.md`:
  - C1: para logo no início se faltar qualquer um dos 4 segredos `BQ_UPLOAD_*`, dizendo quais (sem exibir valores);
  - C2: a assinatura é conferida pelo texto do `jarsigner` (que devolve código 0 até para arquivo sem assinatura). Recusa AAB sem assinatura, com a chave de depuração ou com uma chave diferente da cadastrada; o SHA-256 do certificado vai para o resumo da execução;
  - C3: base64 com quebras de linha do Windows ou do `certutil` é limpo; keystore, senha e apelido são conferidos com mensagens claras;
  - C4: disparo pela etiqueta `android-v<versão>-<versionCode>`, que precisa bater com o commit (funciona sem levar o fluxo ao `main`);
  - C5: ambiente protegido `assinatura-android` (segredos do ambiente, regra de etiqueta e aprovação opcional);
  - C6: artefato `bible-quest-<versão>-versionCode-<n>-assinado`, guardado por 1 dia;
  - C7: `src/test/assinatura.test.ts` (26 testes, que rodam os trechos de shell do fluxo com textos simulados, sem nenhuma chave ou senha).
- Passo a passo do proprietário: `docs/lancamento/ASSINATURA_ANDROID_PASSO_A_PASSO.md`.
- Jogo, conteúdo, versão 1.0.0 e identificador do pacote inalterados. Nada foi enviado à Google Play.

## Revisão bíblica ARC 1911 concluída — 01/12/2026 (versão 1.0.0, sem mudança de versão)

- **Aviso "Em revisão contra a fonte" removido**, com autorização do responsável, depois da conferência dos 9 trechos pendentes nas imagens das páginas impressas da *Biblia Sagrada*, Edição Revista e Corrigida, Lisboa, 1911 (acervo FaithofGod). Evidências em `docs/relatorios/VALIDACAO_FINAL_ARC1911.md`.
- Ocorrências removidas (3):
  - nota da fonte exibida nas fases do Modo História (`src/data/story/index.ts`): agora diz só "Texto bíblico: Almeida Revista e Corrigida, edição de 1911 (domínio público), com ortografia atualizada.";
  - página Sobre (`src/pages/About.tsx`);
  - comentário das perguntas gerais (`src/data/questions/geral.ts`).
- Teste `arc1911.test.ts` atualizado: em vez de exigir o aviso, confere que ele não aparece mais e que a fonte continua identificada.
- Nenhum texto bíblico, pergunta, resposta, explicação ou referência foi alterado.
- `ROADMAP.md`: revisão textual de Gênesis e Êxodo marcada como concluída.

## Correções editoriais ARC 1911 — 29/11/2026 a 01/12/2026 (versão 1.0.0)

- Auditoria editorial (`docs/relatorios/AUDITORIA_EDITORIAL_ARC1911.md`) e 22 correções aplicadas (`CORRECOES_EDITORIAIS_ARC1911.md`): 9 passagens, 13 perguntas, ficha de Enoque e 8 referências completadas; Êxodo 3:14 passou a "SEREI O QUE SEREI".
- Validação dos 9 trechos nas páginas impressas de 1911 (`VALIDACAO_FINAL_ARC1911.md`): todos aprovados.

## Documentação — 24/11/2026 — auditoria de prontidão para a versão 1.0 (sem mudança no jogo)

- `docs/relatorios/AUDITORIA_PRONTIDAO_1_0.md` e `.pdf`: 23 áreas avaliadas, cada uma com evidência no código, situação, risco, prioridade, esforço e critério de aceitação.
- O relatório traz também o plano de entregas em 9 passos e as decisões necessárias.
- Evidência: `docs/relatorios/evidencias/auditoria-1.0/personagens-na-central.png`.
- Nenhum código, configuração ou fluxo foi alterado.

## Android, preparação do teste em aparelhos físicos — 24/11/2026 (em avaliação)

- **Build de diagnóstico ampliado:** os registros vão também para o `adb logcat` (etiqueta `BQDiag`), para medir num celular sem nenhuma ferramenta conectada. Registra:
  - início do processo, `onCreate`, segundo plano e foco;
  - boas-vindas visível, Central visível e cena 3D pronta;
  - tempo de resposta aos toques e travamentos da thread principal.
- **Novo analisador** `tools/android/diagnostico/analisar-logcat.cjs`: gera a tabela por abertura a partir do registro. Ele roda também no emulador, a cada execução do fluxo de diagnóstico.
- **Roteiro** `docs/relatorios/ANDROID_TESTE_APARELHOS_FISICOS.md`, com:
  - instalação, coleta com `adb logcat` e dez cenários (com internet, modo avião, segundo plano, toques durante a abertura e qualidade 2D);
  - tabela comparativa entre o aparelho de entrada e o intermediário.
- **APK de diagnóstico como artefato** (`bible-quest-0.17.9-diagnostico-NAO-DISTRIBUIR`), apagado em **7 dias**. Autorizado em 24/11/2026, sabendo que o repositório é público.
- O jogo, o APK oficial e o site não mudaram, e nenhuma otimização foi feita.

## Android, diagnóstico da Central 3D — 24/11/2026 — build temporário de diagnóstico (em avaliação)

- **Novo fluxo `android-diagnostico.yml`** com um build temporário e separado: versão `0.17.9-diagnostico`, que não é guardada como artefato nem publicada.
- **Instrumentação aplicada só dentro do executor** (`tools/android/diagnostico/instrumentar.cjs`). Ela registra:
  - os quatro valores de que o efeito da cena 3D depende, antes e depois de cada execução, com o motivo;
  - horário, montagem e desmontagem do canvas e ciclo de vida da página;
  - bloqueios da thread principal do Android e ANR.
- **Cenários:** abertura normal, modo avião e volta do segundo plano; com as animações do sistema desligadas, ligadas e desligadas de novo.
- **APK oficial sem mudança:** o fluxo `android.yml` agora falha se encontrar qualquer instrumentação de diagnóstico no APK. Jogo, cena e site não mudaram, e nenhuma correção foi feita.

## Android, etapa 1, fechamento — 24/11/2026 — permissão INTERNET, ícone e diagnóstico da Central 3D (em avaliação)

- **Permissão INTERNET removida** do `AndroidManifest.xml`: o aplicativo não declara nenhuma permissão. Nenhuma permissão alternativa foi adicionada. O fluxo do APK passa a falhar se a permissão voltar.
- **Links externos:** a verificação no emulador confere que "Fonte no Commons" abre no navegador do sistema e que o voltar retorna ao jogo.
- **Ícone:** medalhão reduzido a 88 % dentro da área segura do ícone adaptativo, no colorido e no monocromático, com as mesmas cores, cruz e Bíblia.
- **Tela de abertura sem mudança:** passa a usar imagem própria (`ic_splash`, cópia exata da anterior; desenho em `tools/android/icone-abertura.svg`). As imagens `splash.png` não mudaram.
- **Central 3D ao reabrir sem internet:** novo diagnóstico `tools/android/diagnostico-central.cjs`, que só observa e não muda o jogo. Resultado em `docs/relatorios/ANDROID_ETAPA_1_FECHAMENTO.md`.
- O jogo, o conteúdo e o site não mudaram: o build do site continua idêntico à 0.17.9.
- **Testes:** 213, em 19 arquivos.
- **Correção num teste (sem mudar o jogo):** o teste do desafio diário falhava em alguns dias, já na 0.17.9, porque o assistente que responde as perguntas não tratava o tipo "associar" (`match`), que o diário sorteia em certas datas (como 24/11/2026). O assistente passou a responder esse tipo.

## Android, etapa 1, complemento — 23/11/2026 — verificações pedidas na avaliação (em avaliação)

- Novo fluxo `android-verificacoes.yml` (iniciado à mão, ou quando ele mesmo muda), com o script `tools/android/verificacoes-complementares.cjs`:
  - capturas da tela de abertura e do ícone no lançador;
  - depuração do WebView ligada no APK de depuração e desligada num build de lançamento de teste (assinado só com a chave de depuração do executor, não publicado);
  - teste do aplicativo sem a permissão INTERNET.
- As capturas do emulador e os resultados ficam em `docs/relatorios/evidencias/android-etapa-1/`.
- Complemento do relatório: `docs/relatorios/ANDROID_ETAPA_1_COMPLEMENTO.md`.
- O jogo, o APK oficial e o site não mudaram.

## Android, etapa 1 — 23/11/2026 — Aplicativo Android com Capacitor 8 (em avaliação)

Branch `claude/bible-quest-android`, criada a partir de `4815afa` (0.17.9). Não foi integrada ao `main` nem publicada na Google Play. Relatório: `docs/relatorios/ANDROID_ETAPA_1.md`.

- **Estrutura:**
  - Capacitor 8.6.2 (`@capacitor/core`, `android`, `cli`) e os plugins oficiais `app` (botão voltar), `splash-screen` e `browser`;
  - `capacitor.config.ts` com o identificador `com.kzanntech.biblequest`;
  - projeto `android/` com mínimo API 24 e alvo API 36;
  - o jogo vem dos arquivos locais de `dist`, sem site remoto, e funciona sem internet.
- **Build do aplicativo separado do site:** `npm run build:android` (modo `android`, constante `__ANDROID__`). O build do site continua **idêntico à 0.17.9**: os 106 arquivos têm o mesmo SHA-256.
- **Experiência nativa:**
  - ícone adaptativo próprio, com versão monocromática;
  - tela de abertura do Android 12+;
  - barras do sistema no tom do jogo, com a página encaixada entre elas;
  - botão voltar;
  - retrato nos celulares e rotação livre em tablets;
  - links externos no navegador do sistema;
  - leitura em voz alta oculta.
- **Só no aplicativo:**
  - painel administrativo fora do pacote;
  - multiplayer de demonstração desativado (sem o atalho, a rota leva ao treino livre);
  - ranking sem a aba das partidas de demonstração;
  - nenhum SDK de anúncios ou de análise.
- **GitHub Actions** (`android.yml`): testes, typecheck, builds, APK de depuração como artefato e verificação num emulador Android 16. Sem chave de assinatura nem segredos.
- **Testes:** 212, em 19 arquivos (15 novos em `android.test.tsx`).

## 0.17.9 — 23/11/2026 — Passo 1.7, entrega 2: Biblioteca (Sala de Estudos) (em avaliação, não publicada)

Desenvolvida só na branch `claude/loving-carson-8mrbjo`, sobre a 0.17.8; não foi integrada ao `main` nem publicada. Relatório: `docs/relatorios/ETAPA_2_FASE_1_PASSO_1_7_BIBLIOTECA.md`; evidências em `docs/relatorios/evidencias/etapa-2-fase1-0.17.9-biblioteca/`.

- **Biblioteca, fichas de personagem, livro e lugar e linha do tempo:**
  - fichas da página de aventura em papel;
  - placas, abas, faixas de título e etiquetas de data em couro;
  - destaques e progresso em lamparina;
  - moldura terra;
  - textos sobre o céu do topo em marfim.
- **Contraste:** textos abaixo de 4,5:1 nas telas da Biblioteca, de 18 para **0**.
- **Mesma metodologia de Conquistas:** regras só em `ambientes.css`, limitadas à Biblioteca e desligadas no alto contraste; nenhuma regra antiga removida.
- **Preservado:**
  - o alto contraste idêntico à 0.17.8;
  - a Central idêntica;
  - Conquistas, Perfil, Quiz e História sem alteração;
  - foco, toque, cliques e teclado iguais.
- **Testes:** 197, em 18 arquivos.

## 0.17.8 — 23/11/2026 — Passo 1.7, entrega 1: Conquistas (Sala dos Troféus) (em avaliação, não publicada)

Desenvolvida só na branch `claude/loving-carson-8mrbjo`; não foi integrada ao `main` nem publicada. Relatório: `docs/relatorios/ETAPA_2_FASE_1_PASSO_1_7_CONQUISTAS.md`; evidências em `docs/relatorios/evidencias/etapa-2-fase1-0.17.8-conquistas/`.

- **Nova camada `src/styles/ambientes.css`:** só tokens, carregada depois da ponte. Toda regra fica limitada ao ambiente e desligada no alto contraste. Nesta entrega, só o bloco de Conquistas.
- **Conquistas:**
  - faixas de título em veludo com letras de ouro;
  - cartões em pergaminho liso com moldura de ouro;
  - conquistas e medalhas obtidas em placa de veludo;
  - louro das medalhas em bronze, prata ou ouro, só pela aparência, sem mudar dados;
  - bloqueadas sem transparência.
- **Contraste:** textos abaixo de 4,5:1 em Conquistas, de 49 para **0**.
- **Preservado:**
  - o alto contraste idêntico à 0.17.7;
  - a Central idêntica;
  - Biblioteca, Perfil, Quiz e História sem alteração;
  - foco, toque, cliques e teclado iguais;
  - nenhuma regra antiga removida.
- **Testes:** 196, em 18 arquivos (7 novos em `ambientes.test.ts`).

## Documentação — 23/11/2026 — Passo 1.7: diagnóstico e planejamento (sem nova versão do jogo)

- **Relatório:** `docs/relatorios/ETAPA_2_FASE_1_PASSO_1_7_DIAGNOSTICO.md` (e `.pdf`), sobre a migração das telas antigas para as paletas aprovadas, ambiente por ambiente.
  - Matriz por ambiente: telas, componentes, cores atuais e de destino, alterações, riscos, critérios e esforço.
  - Ordem proposta: Conquistas → Biblioteca → Perfil → Quiz → História.
- **Medições (teste local, nada mudou no jogo):**
  - a ponte alcança de 12% a 79% das telas com barra superior, mas de 0% a 6% dos mapas, cenas, perguntas, Biblioteca, Perfil e Conquistas, que usam cores fixas;
  - a Central não depende das variáveis antigas.
- **Risco principal:** uma regra de ambiente venceria o alto contraste. Toda regra fica sob `html:not([data-contrast='alto'])`.
- **Código:** nenhuma linha alterada. Aguarda avaliação.

## 0.17.7 — 23/11/2026 — Fase 1 da Etapa 2, passo 1.6: alto contraste unificado (aprovada e publicada)

**Publicação oficial (23/11/2026):**
- Aprovada e integrada ao `main` por fast-forward (`ad92ca2` → `9dacff7`), com `d0678f7` preservado no histórico, sem conflitos.
- O fluxo oficial (run 92) passou e publicou no GitHub Pages. O site serve `assets/index-CLE677Uq.js` e `assets/index-BVuaq63J.css`, os mesmos arquivos do build local (SHA-256 iguais).
- Verificação no site, no celular e no computador:
  - "Versão 0.17.7" no rodapé e na página Sobre;
  - modo normal e alto contraste sem mudança de estilo em relação ao build local (85 e 84 de 88 capturas idênticas; o resto é tempo de carregamento);
  - a Central igual à 0.17.6 sem foco, com o painel aberto e fechado;
  - Tab e Shift+Tab na ordem aprovada, sem foco encoberto com o painel aberto, e foco preso e Esc nas janelas dos mapas;
  - nenhum erro de JavaScript, nenhuma falha de carregamento e nenhuma rolagem horizontal.
- Registro completo: `docs/relatorios/evidencias/etapa-2-fase1-0.17.7/VERIFICACAO_PUBLICACAO.md`.

Relatório: `docs/relatorios/ETAPA_2_FASE_1_PASSO_1_6.md`; evidências em `docs/relatorios/evidencias/etapa-2-fase1-0.17.7/`.

- **Um só alto contraste:** o modo antigo (preto e amarelo, em `global.css`) e o da Central (terra e marfim) viraram um modo só, na família da Central.
  - Valores em `tokens.css`: tokens `--ac-*` e as variáveis antigas pela ponte.
  - Regras das telas antigas em `src/styles/alto-contraste.css`, só com tokens.
  - Saíram de `global.css` só o bloco de variáveis e as 5 regras do modo antigo.
- **Problema corrigido:** o modo antigo pintava de preto os cartões claros de Biblioteca, Perfil e Conquistas, mas deixava o texto escuro. Agora esses cartões ficam em pergaminho sólido com texto e borda em tinta.
  - Medição de 3.523 textos em 27 telas: abaixo de 4,5:1 eram 257 no alto contraste da 0.17.6; agora são **0** (o modo normal continua com 103).
- **Também no alto contraste:**
  - respostas certa e errada com preenchimento sólido;
  - alternativa descartada sem transparência;
  - item escolhido em ouro com texto escuro;
  - aviso do próximo mundo legível;
  - botão de perigo em vermelho escuro sobre pergaminho.
- **Central:**
  - sem foco, continua idêntica pixel a pixel, também no alto contraste;
  - só no alto contraste, o anel marfim do foco volta ao topo e ao botão Missões (ele estava apagado). O foco insuficiente na Central caiu de 7 para 0.
- **Preservado:**
  - a opção "Alto contraste" e a preferência salva (mesma chave e formato);
  - a redução de animações;
  - o modo normal, sem nenhuma mudança;
  - funcionalidades, rotas e dados.
- **Painel de missões aberto (verificação final):** Tab e Shift+Tab estavam parando em rótulos e placas encobertos pelo painel (até 5 por combinação). Agora pulam o que fica embaixo dele (`usePularEncobertos`), sem mudar a aparência. Com o painel fechado, a ordem é a de sempre. A medição geral de foco caiu para 0 insuficientes no modo normal e no alto contraste.
- **Testes:** 190, em 17 arquivos (7 novos em `altoContraste.test.tsx` e 1 em `acessibilidade.test.tsx`).

## 0.17.6 — 21/11/2026 — Fase 1 da Etapa 2, passos 1.4 e 1.5: acessibilidade base e identificação dos ambientes (aprovada e publicada)

**Publicação oficial (21/11/2026):**
- Aprovada e integrada ao `main` por fast-forward (`766d705` → `389468c`), sem conflitos e com o histórico preservado.
- O fluxo oficial (run 87) passou e publicou no GitHub Pages. O site serve `assets/index-CAU2Jrfx.js` e `assets/index-oSlaMjt9.css`, os mesmos arquivos do build local (SHA-256 iguais).
- Verificação no site, no celular e no computador:
  - "Versão 0.17.6" no rodapé e na página Sobre;
  - a Central sem foco idêntica à 0.17.6 aprovada, com o anel duplo pelo teclado;
  - Tab e Shift+Tab na ordem aprovada, e o foco preso e o Esc nas janelas dos mapas;
  - 84 das 88 capturas idênticas ao build local; as outras 4 só por tempo de carregamento;
  - nenhum erro de JavaScript, nenhuma falha de carregamento e nenhuma rolagem horizontal.
- Registro completo: `docs/relatorios/evidencias/etapa-2-fase1-0.17.6/VERIFICACAO_PUBLICACAO.md`.

**Finalização da Central (autorização adicional, 21/11/2026):**
- **Foco:** anel duplo do botão Missões (tinta por fora, marfim por dentro) nos rótulos da cena (3D e 2D), no Perfil e nas Configurações do topo, nas placas dos modos e no "Continuar". Na Central, os elementos sem indicador suficiente passaram de 13 para 0, no celular e no computador.
- **Toque:** a área invisível dos rótulos da cena passou a 46 px de altura; antes media 42–43 px no celular. O tamanho visual não mudou.
- **Validação:**
  - sem foco, a Central é idêntica pixel a pixel à 0.17.6 aprovada;
  - a ordem do Tab e do Shift+Tab é a mesma;
  - os 1.082 elementos interativos mantêm o clique no mesmo lugar;
  - 182 testes passando.
- Relatório atualizado (seção 14).

**Primeira entrega:**

Desenvolvida só na branch `claude/loving-carson-8mrbjo`. Não foi integrada ao `main` nem publicada. Relatório: `docs/relatorios/ETAPA_2_FASE_1_PASSOS_1_4_E_1_5.md`; evidências em `docs/relatorios/evidencias/etapa-2-fase1-0.17.6/`.

- **Passo 1.4 — acessibilidade base** (`src/styles/acessibilidade.css`, só tokens):
  - **Áreas de toque de 44 × 44 px** com área invisível (pseudo-elemento centralizado) em links da barra superior, "Voltar", botões pequenos e de ícone, fichas, amostras de cor, links do rodapé e soltos, interruptores e baú do topo. Elementos abaixo de 44 px: de 417 para 4 de 815. Os 4 restantes são links dentro de frases, isentos pela WCAG.
  - **Única mudança visível de tamanho:** o seletor de dificuldade do mapa do Quiz passa de 36 para 44 px de altura, porque um `<select>` não aceita área invisível.
  - **Foco com contraste:**
    - sobre pergaminho e fundos claros, azul de foco sobre claro (5,4:1);
    - nas páginas de aventura, tinta escura;
    - sobre madeira, marfim;
    - nos controles sobre cenários, anel duplo de tinta e marfim;
    - nos campos, contorno sólido.

    Elementos sem foco suficiente: de 73 para 13, todos na Central e fora da autorização.
  - **Teclado:** o foco fica preso nas janelas da fase, da ajuda, do baú, da introdução do mundo e da recompensa de item (novo hook `usePrenderFoco`). A ajuda do mapa passa a fechar com Esc.
- **Passo 1.5 — identificação dos ambientes:** o Layout marca a aplicação com `data-ambiente`:
  - `central`, `historia`, `quiz`, `biblioteca`, `perfil` e `conquistas` (`src/components/layout/ambiente.ts`);
  - telas de serviço ficam neutras;
  - **nenhum fundo, cor, gradiente ou componente temático foi ativado**: só `tokens.css` seleciona o atributo, e os tokens de ambiente só são lidos pelos componentes base, que nenhuma tela usa.
- **Central:** só as duas correções autorizadas.
  - Foco do painel de missões: anel duplo no botão Missões e azul escuro no botão de fechar e nos itens.
  - Selo de aviso: `--feedback-selo`, com o marfim sobre ele passando de 4,05:1 para 5,64:1.
  - Pixel a pixel, só os dois selos mudaram.
- **Correção durante a validação:** a área invisível do `li.chip` (Biblioteca) cobria o link de dentro. Agora a regra vale só para elementos clicáveis, e o clique no centro de todos os elementos chega aonde chegava na 0.17.5.
- **Preservado:**
  - funcionalidades, rotas, dados e progressão;
  - estilos antigos (nenhum removido);
  - os dois sistemas de alto contraste (separados);
  - a animação reduzida.
- **Testes:** 181, em 16 arquivos (8 novos em `acessibilidade.test.tsx`); 182 depois da finalização da Central.

## Documentação — 20/11/2026 — Cabelos 3D ficam para a Etapa 4 (sem nova versão do jogo)

- **Decisão registrada** no ROADMAP e em `docs/planos/ETAPA_2_DECISOES_OFICIAIS.md`: os cabelos 3D novos ficam para a Etapa 4, sem geração nem prévias na Etapa 2.
- **Pendência:** a sexta imagem de referência (cabelo médio com barba) ainda precisa ser enviada como arquivo.

## 0.17.5 — 16/11/2026 — Fase 1 da Etapa 2, passos 1.1 a 1.3: tokens, ponte e componentes base (aprovada e publicada)

**Publicação oficial (20/11/2026):**
- Aprovada tecnicamente e integrada ao `main` por fast-forward (`7e8ab4e` → `63f0277`), sem conflitos e com o histórico preservado.
- O fluxo oficial (run 82) passou e publicou no GitHub Pages. O site serve `assets/index-BKcrlNjs.js` e `assets/index-gnN6_pAH.css`, os mesmos arquivos do build local.
- Verificação no site, no celular e no computador:
  - "Versão 0.17.5" no rodapé e na página Sobre;
  - a Central idêntica à 0.17.3 pixel a pixel (3D e 2D) e com todas as funções;
  - as 39 variáveis antigas idênticas às do build de produção da 0.17.4;
  - as 88 capturas sem nenhuma mudança de estilo;
  - nenhum erro de JavaScript, nenhuma falha de carregamento e nenhuma rolagem horizontal.
- Registro completo: `docs/relatorios/evidencias/etapa-2-fase1-0.17.5/VERIFICACAO_PUBLICACAO.md`.


Base visual comum, **sem mudança na tela**. A Central continua idêntica à 0.17.3. Não mudaram rotas, navegação, dados, regras, funcionalidades nem dependências, e nenhum CSS antigo foi removido. Detalhes na seção 15 de `docs/relatorios/ETAPA_2_FASE_1_AUDITORIA_VISUAL.md` (e `.pdf`).

- **Passo 1.1 — tokens:** `src/styles/tokens.css` foi ampliado em quatro camadas (paleta, significado, componentes e ambientes). Entraram tokens de:
  - feedback, foco sobre fundo claro, links e bordas;
  - interação (área de toque de 44 px, desativado, passar o mouse e pressionar);
  - camadas (`z-index`), tipografia e raio de janela;
  - ambientes (`[data-ambiente]` para História, Quiz, Biblioteca, Perfil e Conquistas).

  Os tons novos dos ambientes **não estão aplicados**, e nenhuma tela usa `data-ambiente`.
- **Passo 1.2 — ponte de compatibilidade:** `src/styles/ponte.css`, carregado depois de `global.css` e de `tokens.css`, liga as 39 variáveis antigas aos valores legados **exatos** (HEX, opacidade, gradiente, sombra, medida e fonte). O alto contraste e a animação reduzida antigos continuam valendo.
- **Passo 1.3 — componentes base:** 11 componentes em `src/styles/componentes/base-*.css` (prefixo `bq-`, só tokens, sem HEX), com as estruturas reutilizáveis em `src/components/base/index.tsx`:
  - Botão, Painel, Cartão, Janela, Aviso, Mensagem rápida;
  - Campo, Progresso, Abas, Cabeçalho, Voltar.

  Nenhuma tela os usa ainda.
- **Folha de amostras** (só documento): `docs/relatorios/evidencias/etapa-2-fase1-amostras/`, com os seis ambientes, botões, painéis, cartões, abas e títulos e o contraste medido. Ela mostrou que a cor de acento de História e do Perfil não serve como texto, e foi criado o token `--amb-acento-texto`.
- **Testes:** 173, em 15 arquivos (18 novos):
  - `ponte.test.ts`: ponte, valores legados, ordem de importação, tokens da Central, ambientes e ausência de HEX;
  - `base.test.tsx`: teclado e nomes acessíveis dos componentes.
- **Comparação visual** (88 capturas, data fixa e animações reduzidas, contra a referência da 0.17.4):
  - 43 idênticas;
  - 38 só com a linha da versão no rodapé;
  - 2 na página Sobre, com a versão;
  - 5 variações naturais (personagem andando, carregamento e retrato);
  - **0 mudanças inesperadas**.

  Com o código novo e a versão ainda 0.17.4, 84 idênticas e 4 variações naturais. Registro: `docs/relatorios/evidencias/etapa-2-fase1-0.17.5/COMPARACAO.md`.

## Documentação — 16/11/2026 — Fase 1 da Etapa 2: auditoria visual e proposta da base comum (sem nova versão do jogo)

Etapa de análise. Não houve mudança em código, estilos, componentes ou funcionalidades; a versão do jogo continua 0.17.4. A auditoria não foi publicada no `main` e aguarda aprovação.

- `docs/relatorios/ETAPA_2_FASE_1_AUDITORIA_VISUAL.md` (e `.pdf`):
  - **Inventário:** 251 cores HEX diferentes nos estilos (259 pares quase iguais), 57 tamanhos de fonte, 85 sombras, 19 raios, 33 espaços, 20 pontos de quebra, 173 seletores redefinidos e 0 usos dos tokens da Central em `global.css`; 18 variantes de botão medidas nas telas.
  - **Proposta de tokens em quatro camadas:**
    - paleta;
    - significado;
    - componentes;
    - ambientes (`[data-ambiente]` para História, Quiz, Biblioteca, Perfil e Conquistas).

    Inclui a ponte de compatibilidade das variáveis antigas e o contraste calculado de cada combinação.
  - **Componentes a padronizar:** botão, painel, cartão, janela, aviso, mensagem rápida, campo, progresso, abas, cabeçalho e "voltar".
  - **Fechamento:** riscos, ordem de migração (passos 1.1 a 1.8), critérios de aceitação e esforço estimado.
- Pontos de acessibilidade encontrados (a correção depende de aprovação):
  - foco azul claro sobre pergaminho (1,87:1, abaixo de 3:1);
  - selo de aviso da Central (4,05:1);
  - elementos interativos entre 30 e 40 px, abaixo da meta de 44 px;
  - dois sistemas de alto contraste.
- Amostras reais de botões, painéis e outros componentes em `docs/relatorios/evidencias/etapa-2-fase1-auditoria/`.

## 0.17.4 — 16/11/2026 — Fase 0 da Etapa 2: legibilidade e navegação (aprovada e publicada)

**Publicação oficial (16/11/2026):**
- Aprovada e integrada ao `main` por fast-forward (`64f2b1f` → `058baa6`), sem conflitos e com o histórico preservado.
- O fluxo oficial (run 76) passou e publicou no GitHub Pages. O site serve `assets/index-DWTM3Srj.js`, o mesmo pacote do build local.
- Verificação no site publicado, no celular e no computador:
  - as cinco correções, com os mesmos contrastes medidos antes da publicação;
  - a navegação oficial e o Desafio diário pelos dois caminhos;
  - "Versão 0.17.4" no rodapé e na página Sobre;
  - a Central em 3D e 2D preservada;
  - 80 capturas sem erros de JavaScript, sem falhas de carregamento e sem rolagem horizontal.
- Registro completo: `docs/relatorios/evidencias/etapa-2-fase0-0.17.4/VERIFICACAO_PUBLICACAO.md`.


Correções pontuais aprovadas a partir do diagnóstico visual, sem reformular telas. A Central 0.17.3 não mudou: os arquivos dela estão intactos, e as capturas em 3D e 2D, no celular e no computador, são idênticas pixel a pixel. Também não mudaram regras, dados, pontuação, progresso, desbloqueios, rotas, links nem dependências. Relatório: `docs/relatorios/ETAPA_2_FASE_0_CORRECOES.pdf` (e `.md`).

- **Avisos (X4):** o título dos avisos sobre pergaminho estava em marfim, ilegível (cerca de 1,2:1). Agora fica em marrom, de 8,2:1 a 8,3:1 nos 9 avisos conferidos: Ranking, Multiplayer (2), Desafio diário (2), Entrar, Perfil local e painel administrativo.
- **Introdução do mundo (H2):** o subtítulo, a chamada e os nomes dos personagens herdavam o marrom do mapa sobre o fundo escuro (de 1,07:1 a 4,22:1). Agora ficam em texto claro com sombra, de 8,1:1 a 14,4:1. Conteúdo, pintura, botão e a regra `markWorldSeen` não mudaram.
- **Perfil (P1):** as tabelas ganharam um painel próprio de pergaminho, em vez de ficar sobre o cenário. O cabeçalho passou de 2,25:1 para 7,2–7,5:1 e as linhas ficaram acima de 11:1. Dados e categorias não mudaram.
- **Biblioteca (B1):** o link "Linha do tempo" na barra de abas passou de 1,33:1 para 7,27:1. As abas e os destinos não mudaram.
- **Navegação no computador (X5):**
  - a barra superior usa os nomes oficiais: Central, História, Quiz, Biblioteca e Perfil;
  - o "Desafio diário" saiu da fila principal e virou um destino secundário, com esse nome, junto das ações da barra (a Central não recebe esse link);
  - a versão exibida no rodapé e na página Sobre vem do `package.json` (`src/versao.ts` e `define` no `vite.config.ts`); antes era "0.17" fixo no rodapé e "Versão 0.3" na página Sobre.
- **Decisões oficiais registradas** em `docs/planos/ETAPA_2_DECISOES_OFICIAIS.md`:
  - nomes da navegação e personalidade de cada área;
  - papel futuro da página do livro;
  - preservação da página antiga da fase;
  - mapas continuam em 2D;
  - Central intocada.
- **Testes:** 155, em 13 arquivos (4 novos em `src/test/fase0.test.tsx`).
- **Varredura:** 84 capturas (42 telas e estados no celular e no computador), sem erros de JavaScript e sem rolagem lateral.

## Documentação — 16/11/2026 — Diagnóstico visual das demais telas (sem nova versão do jogo)

Etapa de análise. Não houve mudança em código, estilos, componentes ou funcionalidades; a versão do jogo continua 0.17.3.

- `docs/relatorios/ETAPA_2_DIAGNOSTICO_VISUAL_TELAS.pdf` (e `.md`): diagnóstico de 38 telas e funcionalidades (História, Quiz, Biblioteca, Perfil, personagens e conquistas, telas complementares), usando a Central 0.17.3 como referência.
  - **Classificação:** 3 aprovadas, 25 precisam de refinamento, 8 precisam de reformulação e 2 não verificáveis.
  - **Cada item traz:** como funciona, evidências no código, avaliação, problemas, o que preservar, direção visual, prioridade, complexidade e critérios de aceitação.
  - **Sequência de implementação** em 6 fases, de 0 a 5.
- 84 capturas reais (celular 390 × 844 e computador 1280 × 800) e 5 recortes de detalhe em `docs/relatorios/evidencias/etapa-2-diagnostico-visual/`.
- Principais achados:
  - três estilos visuais convivendo, e só a Central usa `tokens.css`;
  - cinco defeitos de leitura de correção simples: título dos avisos, introdução do mundo, tabela do Perfil, link da linha do tempo e nomes da barra do computador.

## 0.17.3 — 16/11/2026 — Ajustes finais da Central (aprovada e publicada)

**Publicação oficial (16/11/2026):**
- A Central 0.17.3 foi aprovada visualmente e integrada ao `main` por avanço direto (fast-forward) de `3a87c93` para `a983e98`, sem conflitos e com o histórico preservado.
- O CI do `main` (run 69) passou e publicou no GitHub Pages. O site serve `assets/index-B16ZFxcQ.js`, o mesmo pacote do build local.
- Verificação no site publicado, no celular e no computador:
  - Central em 3D, 13 elementos, jogador novo e alternativa 2D;
  - painel de missões e navegação inferior;
  - Desafio diário pela cena e pelo painel;
  - sem erros no console e sem rolagem horizontal.

  Registro completo: `docs/relatorios/evidencias/etapa-2-central-0.17.3/VERIFICACAO_PUBLICACAO.md`.
- O número do pacote (`package.json`) passou de 0.17.0 para 0.17.3, para acompanhar a versão oficial. Não houve versão nova.


Só a Central do Jogador. Os 13 elementos continuam com os mesmos ids, requisitos e regras de desbloqueio. XP, níveis, conquistas, recompensas, progressão, mapas, perguntas, conteúdo bíblico e as outras telas não mudaram. Relatório: `docs/relatorios/ETAPA_2_CENTRAL_AJUSTES_FINAIS.pdf` (e `.md`).

- **Desafio diário:** o atalho direto voltou à cena, preso ao quadro, com o nome "Desafio diário" e o aviso numérico quando o desafio do dia está pendente. Ele também está no painel de missões. A rota `/diario`, as 5 perguntas, os 30 XP e a regra de uma conclusão por dia não mudaram, porque o atalho só abre a página existente.
- **Quadro de missões:** o papel não mostra mais a palavra "Missões". No lugar, um sol nascente sobre três bilhetes presos por alfinetes, desenhados em código. O quadro e o seu elemento do acampamento continuam.
- **Tablet (768 × 1024):** o poço, a tenda grande e os barris ganharam uma posição própria para o tablet em pé e agora ficam inteiros no quadro. A posição muda gradualmente entre a tela larga, o tablet e a tela estreita.
- **Rótulos:**
  - dois rótulos não ficam mais colados: se encostarem, um desce, com no mínimo 28 px entre eles;
  - a folga em relação ao HUD e à placa "Missões" passou de 14 para 18 px;
  - no celular, "Personagem" fica no alto da tenda e "Biblioteca" sobre a mesa, a cerca de 95 px de distância;
  - no celular, a área invisível de toque cresceu, e todos os rótulos têm pelo menos 44 px de altura, inclusive o do baú só com ícone no 2D;
  - os rótulos ficam a 12 px da borda, para o número de aviso não ser cortado.
- **2D:** o rótulo "Desafio diário" voltou ao quadro, sem passar da borda no celular.
- **Computador:** a lanterna da frente saiu de diante do quadro e foi para a direita do baú; agora o papel do quadro fica inteiro à vista.
- **Testes:** 151, todos passando. Um teste novo confere o Desafio diário pelos dois caminhos (rótulo na cena e painel de missões).
- **Evidências visuais** (acrescentadas depois, sem mudança no jogo e sem nova versão): as capturas originais do relatório estão em `docs/relatorios/evidencias/etapa-2-central-0.17.3/`, com a galeria `GALERIA_EVIDENCIAS.md`. O relatório em texto aponta para ela.

## 0.17.2 — 16/11/2026 — Refinamento final da Central (aguardando avaliação; não publicada no `main`)

Só a Central do Jogador. Os 13 elementos do acampamento continuam com os mesmos ids, regras, requisitos, dados e desbloqueios (`src/data/acampamento.ts` e `src/services/game/acampamento.ts` sem mudanças). Mapas, perguntas, conteúdo bíblico, progressão, XP, conquistas, recompensas, páginas de fases e a estrutura da aplicação também não mudaram. Relatório: `docs/relatorios/ETAPA_2_CENTRAL_REFINAMENTO_FINAL.pdf` (e `.md`).

- **Celular, composição própria em três planos:**
  - perto, nas laterais: fogueira à esquerda (inteira, sem corte) e baú à direita;
  - meio: mesa à esquerda; jarros e poço à direita;
  - fundo: tendas, barris e estandarte à esquerda; quadro, lanternas, palmeiras e ovelhas à direita.
  
  O personagem fica sozinho no centro. Alguns objetos ficam um pouco menores só na tela estreita. Nenhum elemento foi retirado. O tablet usa uma mistura das duas composições, e o computador não mudou.
- **Rótulos:** descem automaticamente quando encostariam no HUD ou na placa "Missões" (folga de 14 px). No celular, o rótulo da tenda fica na altura da porta, e o do baú, logo acima dele.
- **Atalho "Diário" fora da cena:** era um atalho ativo no quadro de missões, mas levava ao **Desafio diário** (`/diario`), não ao antigo "Diário de viagem". O rótulo e o clique no quadro saíram da cena, que agora tem 3 rótulos. O Desafio diário continua no painel de missões (primeiro item), com a mesma página, rota e dados.
- **Painel de missões no celular:** termina acima das ações, sem cobri-las pela metade; o rosto do personagem continua à vista.
- **Testes:** 150, todos passando. O teste da Central confere os 3 rótulos, a ausência do "Diário" na cena e o link do Desafio diário no painel.

## 0.17.1 — 16/11/2026 — Revisão visual da Central (aguardando avaliação; ainda não publicada no `main`)

Só a Central do Jogador. Mapas, perguntas, conteúdo bíblico, progressão e as outras telas não mudaram. Os 13 elementos do acampamento continuam com os mesmos ids, regras, requisitos e dados (`src/data/acampamento.ts` e `src/services/game/acampamento.ts` sem mudanças); só a posição de alguns na cena mudou. Relatório: `docs/relatorios/ETAPA_2_CENTRAL_REVISAO_VISUAL.pdf` (e `.md`).

- **Poço e baú:** o baú foi para perto do personagem e o poço para o fundo, à direita, junto das palmeiras; no computador os dois não se sobrepõem mais. Outros elementos foram reposicionados para não se cobrirem.
- **Rótulos flutuantes:** mais discretos (fundo escuro translúcido, borda fina, texto de 12 px, opacidade 88%), voltando ao destaque no foco e ao passar o mouse. A área de toque continua com 44 px.
- **Cenário:** nuvens mais altas e achatadas, montanhas com menos facetas e neve quente, ciprestes em dois tons, tufos de capim no chão, brilho da fogueira no ar e no chão. Nada escurecido; nenhum modelo 3D ou dependência nova.
- **Celular:**
  - câmera mais alta, para separar os objetos de perto dos de longe;
  - painel de missões abre de baixo para cima, sem cobrir a cabeça e o tronco do personagem, com botão "Fechar missões" (também no computador);
  - placa "Missões" abaixo da barra de XP, e o título do nível cortado com reticências em vez de quebrar a linha.
- **Cena 2D** (alternativa sem 3D): sem mudanças, conferida.
- **Testes:** 150, todos passando; o teste do painel de missões agora também confere o botão de fechar.
- **Desempenho** (vídeo por software, mediana de 3 medições, comparado com a 0.17.0 no mesmo ambiente): tempo até a cena ficar pronta de −6% (celular) a +4% (notebook); quadros por segundo iguais.
- **Problema conhecido:** no celular a cena ainda fica cheia; a fogueira aparece cortada à esquerda e alguns objetos de perto cobrem os de longe.

## 0.17.0 — 14/11/2026 — Central do Jogador: Acampamento de Aventura (Etapa 2, tela piloto)

Implementação do plano `docs/relatorios/ETAPA_2_CENTRAL_PLANO_TECNICO_FINAL.md`, aprovado. Relatório completo: `docs/relatorios/ETAPA_2_CENTRAL_IMPLEMENTACAO.pdf` (e `.md`).

- **Cena 3D** (`src/character3d/acampamento.ts`):
  - sem as duas cidades; no lugar, uma cordilheira média com névoa, florestas em instâncias (ciprestes e árvores de copa redonda) e formações rochosas;
  - céu de fim de tarde mais profundo e névoa quente;
  - texturas geradas em código (terra com cascalho, veios de madeira, grão em pedra e lona);
  - câmera mais próxima e quase nivelada: o personagem ocupa de 41 a 43% da altura da cena (fica à direita do centro no computador) e a paisagem aparece atrás dele;
  - rótulos presos à borda quando o objeto sai do quadro.
- **Os 13 elementos de evolução** continuam iguais: quantidade, regras, requisitos, dados e recompensas (`src/data/acampamento.ts` e `src/services/game/acampamento.ts` não mudaram). As posições de alguns foram trazidas para dentro do quadro, para continuarem visíveis com a câmera nova.
- **Cena 2D:** sem a cidade; cordilheira, florestas, rochas, brilho da fogueira e vinheta; o personagem passa a ocupar cerca de 41% da altura da cena (medido pela área desenhada); objetos nas bordas no celular, onde o rótulo do baú mostra só o ícone (o nome continua no rótulo acessível) para não encostar no cajado.
- **Interface:**
  - HUD com retrato, nível, XP, estrelas, sequência e configurações;
  - placa "Missões", que abre um painel (`PainelMissoes`) com desafio diário, continuar jornada, baús, revisão inteligente, próximo no acampamento e progresso geral;
  - ações (`AcoesAcampamento`): "Começar/Continuar" (marca a fase como visitada e abre a cena narrativa, como "Começar fase" no mapa) entre as placas do Modo História (floresta) e do Modo Quiz (azul profundo).
- **Diário de viagem** retirado da Central. Revisão no painel de missões; Estatísticas, Ranking, Conquistas e Revisão em novos atalhos do Perfil. Histórico e aviso de perfil local continuam no Perfil. Nenhuma tela, rota ou dado removido.
- **Navegação global** (`NavegacaoGlobal`): Central, História, Quiz, Biblioteca e Perfil; continua oculta nos mapas, perguntas, cenas e resultados.
- **Estilos novos:**
  - `src/styles/tokens.css`, com a paleta "Crônicas da Jornada" (o único arquivo com HEX dos estilos novos);
  - `componentes/` (navegação, HUD, placas e painel);
  - `telas/acampamento.css`.
  
  O bloco antigo da Central e da barra inferior saiu de `global.css`.
- **Testes:** 150 (6 novos em `src/test/central.test.tsx`); o teste da Central e o do menu foram atualizados.
- **Desempenho** (Chromium com vídeo por software, mediana de 3 medições, mesmo ambiente):
  - tempo até a cena ficar pronta: celular −3%, tablet +5%, computador +5%, notebook +8%;
  - quadros por segundo: de 10 a 20% menores.

## 0.16.6 — 14/11/2026 — Plano da Central em texto

Sem mudança no jogo.

- `docs/relatorios/ETAPA_2_CENTRAL_PLANO_TECNICO_FINAL.md`: versão em texto (Markdown) do plano técnico da Central, com o mesmo conteúdo do PDF, para ferramentas que não leem PDF (por exemplo, outro assistente de IA).
- `CLAUDE.md`: os próximos relatórios em PDF também ganham uma versão em texto `.md`.

## 0.16.5 — 14/11/2026 — Plano técnico consolidado da Central do Jogador

Sem mudança no jogo.

- `docs/relatorios/ETAPA_2_CENTRAL_PLANO_TECNICO_FINAL.pdf`: versão final do plano da tela piloto, com as seis decisões aprovadas:
  - barra inferior com Central, História, Quiz, Biblioteca e Perfil;
  - diário de viagem fora da Central;
  - sem cidades na cena;
  - os 13 elementos de evolução preservados;
  - barra oculta nos mapas;
  - página antiga da fase mantida.
- O plano lista arquivos, componentes, organização visual, personagem, elementos, navegação, mapa de acessos preservados, responsividade, testes e critérios de aceitação. Ele aguarda aprovação para ser implementado.

## 0.16.4 — 14/11/2026 — Relatório da Etapa 2 em PDF

Sem mudança no jogo.

- `docs/relatorios/ETAPA_2_DIRECAO_ARTISTICA_E_PLANO.pdf`: decisões G1–G8 aprovadas e plano técnico da Central do Jogador. O plano aguarda aprovação; nada dele foi implementado.
- `CLAUDE.md`: nova regra. Todo relatório em PDF é publicado em `docs/relatorios/`, com um commit só de documentação, inclusive nas etapas de análise (autorização do dono do projeto em 14/11/2026).

## 0.16.3 — 14/11/2026 — Relatórios em PDF no repositório

Sem mudança no jogo.

- Os três relatórios em PDF foram adicionados em `docs/relatorios/`, com acesso público pelo GitHub:
  - `BIBLE_QUEST_AUDITORIA_GERAL.pdf`: auditoria geral da versão 0.16.1;
  - `ETAPA_1_BACKUP_E_PUBLICACAO.pdf`: Etapa 1, concluída;
  - `ETAPA_2A_DIRECAO_ARTISTICA.pdf`: proposta de direção artística, aguardando aprovação; nada dela foi implementado.
- Índice de `docs/` atualizado.

## 0.16.2 — 14/11/2026 — Etapa 1: ponto de retorno e publicação estável

Sem mudança no jogo: personagens, mapas, perguntas e conteúdo bíblico ficaram iguais.

- **Ponto de retorno:** tag anotada `v0.16.1` no commit `5a1a21f`, a versão auditada. Ela foi criada no repositório local da sessão, mas o envio ao GitHub foi recusado pela conexão da sessão; a criação no GitHub fica com o dono do projeto (passo a passo em `docs/planos/PUBLICACAO-E-BACKUP.md`).
- **Causa da falha na publicação:**
  - o ambiente `github-pages` só aceita os ramos `claude/...`, por isso toda publicação pelo `main` era recusada em 2 segundos (execuções 37, 39 e 41);
  - todas as execuções usavam o grupo `pages` com `cancel-in-progress: true`, então o envio ao `main` cancelava a publicação válida do ramo de desenvolvimento (execuções 38 e 40).
- **Correção (não percebida antes):** a versão 0.16.0 nunca foi publicada sozinha. O site ficou na 0.15.0 até a publicação da 0.16.1. A conferência daquela hora procurou um texto (`av-cena`) que já existia na 0.15 e deu falso positivo.
- **Novo workflow** (`.github/workflows/deploy.yml`):
  - produção só pelo `main`;
  - `claude/**` e pull requests só verificam;
  - grupo de publicação `pages-producao` sem cancelamento;
  - permissões de publicação só no job que publica;
  - conferência dos arquivos gerados (`index.html`, scripts, modelos e caminhos relativos).
- **Documentação:** `docs/planos/PUBLICACAO-E-BACKUP.md` (processo, histórico, retorno e limitações); seção de publicação do README.
- **Verificação:**
  - o ramo de desenvolvimento só verificou (execução 44);
  - duas publicações seguidas pelo `main` deram certo: execução 45 (envio) e execução 46 ("Run workflow"), implantações 7790588720 e 7790604371;
  - o site serve os mesmos arquivos da versão auditada;
  - as 23 telas abriram sem erro no site publicado.
- **Tag no GitHub:** `v0.16.1` criada pelo dono do projeto (release pre-release) e conferida: aponta para `5a1a21f`. **Etapa 1 concluída.**

## 0.16.1 — 14/11/2026 — Auditoria geral e plano oficial de evolução

- Novo documento `docs/auditorias/AUDITORIA-GERAL-v0.16.md`, com:
  - diagnóstico de arquitetura, telas, estado, persistência, mapas, personagens, conteúdo, testes, build e publicação, com evidências e classificação de cada funcionalidade;
  - pontos fortes, problemas por gravidade, arquitetura recomendada (mapas em camadas e esqueleto padrão para o 3D), roadmap E0–E10, dependências, critérios de aceitação, esforço e riscos.
- Sem mudança no jogo: o plano aguarda aprovação.
- `ROADMAP.md`: contagem de fases de Gênesis corrigida (20) e referência ao novo plano.

## 0.16.0 — 14/11/2026 — Cena da fase, cenário de Êxodo e telas do acampamento no visual de aventura

- **Cena narrativa da fase** (a história antes das perguntas):
  - acontece sobre a paisagem da região da fase, com faixa de pergaminho no topo (voltar ao mapa, quadros da cena e "Pular");
  - a introdução mostra a pintura da fase numa moldura de madeira;
  - personagens bíblicos em cartões de pergaminho e o personagem do jogador ao lado, também no celular;
  - o texto fica num pergaminho com o título numa faixa; as referências bíblicas parecem um rolo, com as pontas de madeira;
  - os avisos de narrativa dramatizada e a fonte do texto bíblico continuam iguais.
- **Cenário próprio para Êxodo:** quatro regiões no mapa e nas partidas.
  - O rio Nilo: cesto entre os juncos, pirâmide e palmeiras;
  - O deserto de Midiã: a sarça ardente, ovelhas e tenda;
  - As pragas no Egito: porta marcada da Páscoa, obelisco e casas;
  - O mar e o monte Sinai: o mar aberto, o monte com nuvem e relâmpago, as tábuas e a coluna de fogo.
- **Biblioteca, Conquistas e Perfil:** placa de pergaminho no topo, botão de voltar ao acampamento, paisagem ao fundo (biblioteca antiga, salão das conquistas e acampamento) e painéis de pergaminho e madeira. Todo o conteúdo e as funções continuam os mesmos, e o menu inferior continua.
- **Novos arquivos:** `src/components/map/aventura/PaginaAventura.tsx` (moldura das telas) e o cabeçalho `CabecalhoPagina`.
- **Testes:** 144, com 3 novos (regiões de Êxodo, cena da fase e as três telas).

## 0.15.0 — 14/11/2026 — Perguntas e resultado no visual de aventura (etapas 5 e 6)

- **Tela de perguntas:**
  - A partida acontece sobre a paisagem da região da fase: céu, montanhas, chão e marcos. Exemplos: a arca nas fases de Noé, a torre em Babel, pirâmide e celeiro no Egito, e no Quiz a biblioteca, o templo e os pergaminhos do desafio.
  - O cabeçalho virou uma faixa de pergaminho, com botão redondo de sair, progresso, sequência de acertos e moeda de pontos.
  - O cartão da pergunta é de madeira emoldurada.
  - O personagem fica com a fala ao lado também no celular.
  - A barra superior do site some durante a partida.
- **Tela de resultado:**
  - pergaminho sobre a mesma paisagem, faixa com o título e personagem comemorando com raios de luz;
  - estrelas grandes (a do meio maior) e placas de madeira com acertos, erros, aproveitamento e pontos;
  - moeda de XP que gira ao entrar, baú brilhando quando um baú é liberado e confete na vitória;
  - sem o menu inferior, porque os botões levam de volta ao mapa;
  - todos os valores vêm da partida registrada.
- **Novos arquivos:**
  - `src/components/map/aventura/CenarioFundo.tsx`: a paisagem;
  - `src/data/mapas/partida.ts`: o cenário da fase ou do desafio.
- **Animações:** confete e moeda respeitam "reduzir animações".
- **Testes:** 141, com 2 novos (cenário de cada partida e início direto do desafio pela janela). O fluxo completo confere o resultado de vitória.

## 0.14.0 — 14/11/2026 — Mapas de aventura: Gênesis completo e trilha do Quiz

Primeira etapa do redesign de aventura. Antes de mudar o código, foi feita uma auditoria da central e dos mapas: `docs/auditorias/AUDITORIA-v0.14.md`.

- **Modo História:** o mapa virou um mundo de aventura em 2D com camadas.
  - O caminho sobe da fase 1 por regiões ilustradas de Gênesis: criação, Éden, Caim e Abel, Noé, Babel, Abraão, Isaque e Jacó, e José no Egito.
  - O cenário tem paredões de pedra com escadas, lagos e cachoeiras, arca, arco-íris, torre de Babel, tendas, camelo, poço, pirâmide e outros elementos.
- **Fases em medalhão:** ouro quando concluídas, dourada com raios quando é a atual, prata com cadeado quando bloqueadas, e três estrelas embaixo.
- **Cabeçalho em pergaminho:**
  - botões de voltar e de ajuda;
  - placa do mundo visível com as fases concluídas;
  - total de estrelas e botão do baú, que leva até o baú pronto.
- **Janela de apresentação da fase:**
  - número, nome, pintura, descrição, objetivo, referência bíblica, dificuldade, recompensa e estrelas;
  - numa fase bloqueada, explica o requisito e não deixa começar.
- **Modo Quiz:** trilha própria com cenário de templos, biblioteca, pergaminhos, livros, ampulheta, pedras com inscrição, portal e braseiros, em caminho de pedra.
  - Seletor de dificuldade (Iniciante, Intermediário, Avançado e Especialista), uma região por vez.
  - Ícone do tipo de desafio em cada medalhão.
  - Atalhos para o treino livre: por tempo, por tema, avançado e aleatórias.
  - "Começar desafio" na janela já inicia a partida.
- **Sem mudança nas regras de progresso:** os dois modos continuam com desbloqueios separados e compartilham XP, nível e conquistas.
- **Removidos os arquivos do mapa da v0.13:** `Prado.tsx`, `MapaTopo.tsx` e `paletasMapa.ts`.
- **Testes:** 139, com 7 novos em `src/test/mapas.test.tsx`.

## 0.13.3 — 14/11/2026 — Referências dos penteados

- Imagens de referência de 5 peças do editor modular, geradas no Canva no estilo dos corpos base: cabelo longo ondulado, trança, cacheado volumoso e véu (femininos), e cacheado (masculino). Ficam em `tools/personagem/estilizado/referencias/cabelos/`.
- Viram 3D com a cota gratuita do Hugging Face, cerca de 2 por dia. A primeira geração está agendada para 14/11 às 22:45 (Brasília).

## 0.13.2 — 14/11/2026 — Esqueleto e animações nos corpos base

- Os corpos base feminino e masculino ganharam esqueleto (os mesmos nomes de ossos dos personagens do jogo), pesos e as 6 animações: parado, caminhada, corrida, aceno, comemoração e descoberta. Arquivos: `tools/personagem/estilizado/corpos-base/corpo-*-rig.glb` (1,4 MB e 1,8 MB comprimidos).
- **Novo `juntas_auto.py`:** posiciona as juntas de cada corpo. As alturas e a abertura vêm da silhueta de frente, e a profundidade é calculada na malha.
- **Novo `exportar_corpo.py`:** exporta o corpo com esqueleto e animações.
- **`preparar.py`:** novo parâmetro opcional que também reduz o rosto. Nos corpos de cabeça grande, o rosto inteiro tomava quase todo o limite de faces e o resto do corpo ficava quebrado.
- Prévias das poses em `corpos-base/poses-*.png`.
- Ainda não aparecem no jogo. Próximo passo: regiões de cor (pele, cabelo e roupa de baixo) e expressões, e depois as peças.

## 0.13.1 — 14/11/2026 — Corpos base em 3D

- Gerados com o TRELLIS.2 (gratuito, Hugging Face) os modelos 3D dos dois corpos base do editor modular, a partir das imagens `corpo-feminino.png` e `corpo-masculino.png`. Estão em `tools/personagem/estilizado/corpos-base/`, com prévias de frente e de lado.
- Ainda não aparecem no jogo. Próximo passo: esqueleto e animações nos corpos, e depois cabelos, roupas, calçados e acessórios como peças separadas.
- Origem, ferramenta, data e licença registradas em `public/models/personagem/LICENCAS.md`.

## 0.13.0 — 13/11/2026 — Mapas em trilha de fases

- **Modo História e Modo Quiz abrem direto no mapa**, em tela cheia e sem poluição visual. Saíram o cabeçalho com nível e barra de progresso, a lista de mundos, os títulos ao lado das fases, os atalhos e a lista de próximos mundos.
- **Fica só o essencial:**
  - botão redondo para voltar ao acampamento;
  - total de estrelas conquistadas;
  - no Modo Quiz, um botão para o treino livre.
- **Novo visual:**
  - campo claro com céu e montanhas ao longe;
  - caminho sinuoso listrado;
  - ilhas de grama com amendoeiras floridas, árvores, oliveiras, palmeiras, ovelhas, tendas, poço, pirâmide, torre e cidade;
  - flores, borboletas e nuvens.
- **Botões das fases:** redondos e brilhantes, com número grande. As fases concluídas alternam verde, azul, laranja e roxo e têm três estrelas embaixo. A fase atual é dourada e pulsa, e as bloqueadas são cinza com cadeado.
- Cada mundo e cada região tem suas cores e uma fita com o nome (`src/data/paletasMapa.ts`). O cenário é desenhado em código (`src/components/map/Prado.tsx`), sem imagens externas, e fica igual em todas as visitas.
- O título de cada fase continua no nome acessível do botão, lido pelos leitores de tela.
- Testes ajustados ao mapa novo: continuam 132.

## 0.12.0 — 13/11/2026 — Ícones ilustrados

- **Novo componente `GameIcon`** (`src/components/GameIcon.tsx`): 30 ícones coloridos desenhados em SVG, com contorno escuro, brilho e volume, no estilo de jogo de aventura. Exemplos: tenda, túnica, troféu, pilha de livros, pessoa, estrela, chama, baú, pergaminho, mapa, calendário, louros, coroa, escudo, bússola, lamparina, pomba, cérebro, engrenagem, cadeado e coração.
- **Onde aparecem:**
  - menu inferior: o ícone da tela atual sobe e brilha;
  - barra superior;
  - acampamento: estrela, chama, engrenagem e nível no cabeçalho, rótulos dos objetos, botões dos modos e quadro de missões;
  - conquistas, perfil, resultado e modalidades do treino livre.
- Os ícones de ação (setas, fechar, marcar) continuam de traço. Quando não existe versão ilustrada, aparece o ícone de traço.
- **Testes:** 132 (2 novos para os ícones).

## 0.11.0 — 13/11/2026 — Visual de jogo em todas as telas

Todas as telas seguem agora o estilo da central do acampamento:

- **Céu no topo de cada página:** céu azul, pôr do sol, montanhas e colinas que se fundem ao chão escuro. Títulos com sombra para continuar legíveis.
- **Barra superior de madeira:** item ativo em ouro, nível em medalhão e botões redondos de pedra.
- **Painéis como placas de madeira:** borda dourada e relevo nos cartões, estatísticas, fichas da Biblioteca e histórico.
- **Títulos de seção em faixa vermelha com borda dourada.**
- **Botões grandes com relevo:** laranja-dourado (principal) e madeira (secundário), que afundam ao tocar.
- **Abas e opções:** fundo de madeira, com a opção escolhida em ouro.
- **Barras de progresso** douradas e mais grossas.
- **Avisos em pergaminho.**
- **Campos de texto** em papel claro.
- **Rodapé de madeira.**
- **Alto contraste:** desliga as texturas e volta às superfícies lisas.

## 0.10.1 — 13/11/2026 — Organização do repositório

- **README reescrito:** mais curto e com sumário. Reúne como jogar, funcionalidades, tecnologias, como executar, árvore de pastas comentada, como acrescentar conteúdo, testes, publicação, o que depende de servidor e licenças. Saíram as seções repetidas e as informações desatualizadas.
- **Histórico** movido do README para este arquivo (`CHANGELOG.md`). O README mostra só as versões mais recentes.
- **Documentação:**
  - planos em `docs/planos/`;
  - diagnósticos em `docs/auditorias/`;
  - índice em `docs/README.md`.
- **Código:**
  - `Layout` foi para `src/components/layout/`;
  - a tela de perguntas (`QuizRunner` e `QuestionView`) foi para `src/components/quiz/`.
- Nenhuma mudança no funcionamento do jogo.

## 0.10.0 — 13/11/2026 — Central do acampamento

- **Nova tela inicial:** o acampamento do jogador em 3D (Three.js), no lugar do painel.
  - O personagem é o mesmo modelo 3D do criador, no centro. Ele acena ao chegar, faz pequenos gestos, comemora quando há baú pronto e reage ao passar o mouse nos modos.
  - A cena tem tendas, fogueira com chamas, fumaça, faíscas e luz, baú que se abre e brilha quando há baú no mapa, quadro de missões, mesa de estudos, caminho de pedras, montanhas, nuvens e cidades antigas ao fundo.
  - Os objetos são clicáveis (com o mouse, o dedo ou o teclado) e levam às funções reais.
- **Cabeçalho de jogo:** retrato, nome, nível, barra de XP, estrelas, sequência de dias e configurações. Só dados reais: o jogo não tem moedas, então elas não aparecem.
- **Quadro de missões:** desafio diário com contagem regressiva até a meia-noite, próxima fase, baús prontos ou conquista recente, e a próxima melhoria do acampamento com a barra de andamento.
- **Acampamento evolutivo:** 8 elementos novos liberados por nível, fases, conquistas e baús. Não há compras.
- **Botões dos modos:** Modo História ("Explore as Escrituras") em dourado e Modo Quiz ("Teste seu conhecimento") em azul-esverdeado, com o andamento de cada um.
- **Menu inferior:** Início, Personagem, Conquistas, Biblioteca e Perfil, com ícones em medalhões. No acampamento, aparece também no computador.
- **Desempenho:**
  - a cena é gerada por código, sem arquivos extras (cerca de 20 KB, carregados só na tela inicial);
  - um único renderizador;
  - na qualidade leve: sem sombras, 30 quadros por segundo e menos partículas;
  - a animação para quando a tela não está visível;
  - "reduzir movimento" desliga as animações.
- **Testes:** 130 (5 novos para o acampamento; o teste da tela inicial foi refeito).

## 0.9.3 — 13/11/2026 — Novo visual da tela de perguntas

- **Topo:** uma marca por pergunta, verde para acerto e vermelha para erro; pontuação em moeda dourada; contador de acertos seguidos (a partir de 2) com chama.
- **Pergunta:** cartão emoldurado com medalhão do número da pergunta ("3/10").
- **Alternativas:**
  - botões de jogo com relevo e número em moeda dourada;
  - em duas colunas no computador quando as respostas são curtas;
  - animação ao acertar e tremida ao errar.
- **Companheiro:** no computador, o personagem do jogador fica ao lado da pergunta, num pedestal, com um balão de incentivo ("Leia com calma.", "Muito bem!", "Vamos aprender juntos."). O personagem acena quando você acerta e reage quando você erra. As frases são do jogador, não de personagens bíblicos.
- **Explicação:** selo de acerto ou erro e referência em destaque.
- **Acessibilidade:** respeita "reduzir movimento" e o alto contraste; atalhos 1 a 4 continuam valendo.

## 0.9.2 — 13/11/2026 — Novo visual do painel

- **Topo do painel:**
  - pintura de fundo em tom quente, com luz dourada;
  - personagem sobre um pedestal iluminado;
  - cartão translúcido com medalhão do nível, barras de XP mais visíveis e botão **Continuar jornada**, que leva direto à próxima fase.
- **Cartões do Modo História e do Modo Quiz:** botão "Jogar".
- **Atalhos:** ícones em medalhões dourados.
- **Celular:** topo compacto, com o personagem ao lado do cartão e as contagens numa linha só, sem ocupar a tela inteira.

## 0.9.1 — 13/11/2026 — Referências dos corpos base

- Imagens dos corpos base feminino e masculino (roupa justa simples, cabelo preso ou curto, descalços), enviadas pelo dono do projeto, salvas em `tools/personagem/estilizado/referencias/corpo-feminino.png` e `corpo-masculino.png` para virarem os modelos 3D do editor modular. Nenhuma mudança no jogo.

## 0.9.0 — 13/11/2026 — Editor de personagem: cores livres, expressão e troca ao vivo

Primeira entrega do editor modular (`docs/planos/EDITOR-3D-PLANO.md`, Etapas 4 e 6).

- **Cores livres por região:** nova aba **Cores** no guarda-roupa e na criação, para cabelo, túnica, manto, faixa e cinto, e couro.
  - Cada região tem uma paleta de época, a opção "cor original" e um seletor livre (`SeletorDeCor`).
  - A cor livre vale nos dois modelos (estilizado e v0.7) e tem prioridade sobre o tingimento.
- **Expressão de repouso:** Serena, Sorriso, Alegre ou Curiosa, na aba Rosto. Usa os morph targets do modelo.
- **Troca ao vivo:** no modelo estilizado, mudar uma cor só atualiza os uniforms do shader. O personagem não é remontado nem o GLB recarregado (`recolorir` no `Rig`, `soCores` em `heroi.ts`).
- **Shader:** a suavização de claridade agora é por região (forte na pele, leve nas outras). Assim um cabelo escuro pode virar loiro.
- **Interface:** categorias em coluna lateral nas telas largas. Botões **Restaurar aparência original** e **Salvar personagem**.
- **Salvamento:** os campos novos `cores` e `expressao` em `CharacterAppearance` guardam apenas cores (#rrggbb) e identificadores. Valores inválidos vindos do armazenamento são descartados. Perfis antigos mantêm a mesma chave visual.
- **Lógica do editor:** fica em `src/services/game/aparencia.ts` (`definirCor`, `definirExpressao`, `restaurarOriginal`).
- **Testes:** 125 no total. Novos:
  - `editor.test.ts`: cabelo, cores, roupas, acessórios, expressão, salvamento, recuperação, dados corrompidos e restauração;
  - fluxo de ponta a ponta das cores e da expressão.
  - O teste do guarda-roupa passou a usar os novos nomes dos botões.
- **Ainda falta:** cor dos olhos e formatos de olhos, cortes de cabelo, roupas e calçados como peças 3D estilizadas. Dependem do corpo base estilizado (veja o plano).

## 0.8.5 — 13/11/2026 — Plano do editor de personagens modular

- `docs/planos/EDITOR-3D-PLANO.md`: análise do que já existe, arquitetura proposta e lista dos modelos 3D necessários para o editor modular pedido (Etapas 1 a 3). Nenhuma mudança no jogo.

## 0.8.4 — 13/11/2026 — Interface em tons quentes

- O azul-marinho da interface virou marrom-terra quente (variáveis `--navy-*` e as cores fixas equivalentes em `global.css`), combinando com o estilo de animação. O texto continua claro sobre fundo escuro, com o mesmo contraste. O modo de alto contraste não mudou.
- Cantos mais arredondados (cartões com 18 px, botões e campos com 12 px).
- Palco 3D com luz quente: o contraluz azulado virou âmbar, e a luz principal ficou mais quente.
- `theme-color` do navegador acompanha o novo fundo.

## 0.8.3 — 13/11/2026 — Um modelo por personagem

- O jogo agora carrega o modelo próprio de cada personagem (`heroi-<base>.glb`), quando existir, listado em `MODELOS_POR_BASE` (`src/character3d/heroi.ts`). Se o jogador trocar o corpo, ou se o arquivo faltar ou falhar, usa o modelo do corpo, como antes. Novo teste.
- Referências em pose neutra (braços um pouco abertos, mãos vazias) de 6 personagens, geradas no Canva a partir dos desenhos do dono do projeto, em `tools/personagem/estilizado/referencias/`. Os modelos 3D saem um por dia (cota gratuita).

## 0.8.2 — 13/11/2026 — Referências dos outros personagens

- Folha com os 8 personagens enviada pelo dono do projeto: cada figura foi recortada para `tools/personagem/estilizado/referencias/` (com `LEIA-ME.md`), para virar modelo 3D, um por dia, conforme a cota gratuita. Nenhuma mudança no jogo.

## 0.8.1 — 13/11/2026 — Tons de pele do herói estilizado

- O tingimento usa a luminância da textura sobre a cor escolhida, com a diferença de claridade suavizada (expoente 0,5).
- Os tons claros de pele ganham saturação proporcional à claridade (`saturacaoPele`), porque a luz azulada do palco os deixava acinzentados. Os tons médios e escuros ficam como estão.

## 0.8.0 — 13/11/2026 — Herói masculino no estilo de animação 3D

- **Novo herói masculino** publicado: modelo gerado de imagem com o TRELLIS.2 (gratuito), com esqueleto, as seis animações, quatro expressões e acessórios de mão.
- `tools/personagem/estilizado/acabar.py`: separa seis regiões de cor pela textura e pela posição (pele, cabelo, túnica, manto, faixa, couro), aumenta um pouco os olhos, cria as expressões e exporta. O piscar fecha o olho para cima, com a pele da bochecha cobrindo. `montar.sh` faz o processo inteiro.
- **Jogo:** `heroi.ts` reconhece o modelo estilizado (`estilo: animacao` nos extras da cena) e tinge cada região por um shader. Só mudam os texels parecidos com a cor de base; a claridade da cor nova é suavizada, para tons muito claros não estourarem. A cor de base de cada material agora é preservada na conversão para MeshStandardMaterial.
- **Limitações:** a estrutura feminina continua com o modelo v0.7 até a referência feminina ser gerada (a cota gratuita diária do Hugging Face permite poucos modelos por dia). Troca de corte de cabelo, manto, cinto, calçado e barba não aparece no herói estilizado.
- **Testes:** o teste do GLB publicado aceita o modelo estilizado (regiões com cor de base e acessórios); novo teste das cores por região.

## 0.7.4 — 13/11/2026 — Esqueleto e animações no personagem estilizado

- Primeiro modelo estilizado (masculino) gerado da imagem de referência aprovada.
- `tools/personagem/estilizado/preparar.py`: une vértices, reduz para 40 mil faces e põe a malha em metros.
- `tools/personagem/estilizado/rigar.py`: esqueleto com os mesmos nomes de ossos do modelo v0.7 (juntas em `juntas-m.json`), pesos calculados numa cópia fechada da malha e transferidos, saia dividida entre tronco e pernas, braços baixados para a pose de repouso e os mesmos clipes (Idle, Walk, Run, Victory, Greeting, Discovery).
- Correção em `animacoes.py`: canais constantes só são removidos quando estão no valor de repouso (antes, um braço erguido o clipe inteiro podia perder parte da rotação).
- Ainda não integrado ao jogo.

## 0.7.3 — 13/11/2026 — Primeiro teste de imagem para 3D

- `gerar3d.py` agora usa a chave do Hugging Face injetada pelo ambiente (cabeçalho `x-hf-authorization`), sem guardar a chave no código. Teste completo: modelo 3D com textura gerado em cerca de 37 segundos, de graça. O modelo de teste fica fora do Git; nenhuma mudança no jogo.

## 0.7.2 — 13/11/2026 — Início do personagem no estilo de animação

- Regra de imagens do `CLAUDE.md` atualizada, com autorização do dono do projeto: além das obras em domínio público, também são permitidos recursos gerados por IA e recursos CC0, com origem e licença registradas.
- `tools/personagem/estilizado/gerar3d.py`: gera um modelo 3D a partir de uma imagem com o TRELLIS.2 (Microsoft, licença MIT), pela demonstração gratuita do Hugging Face. Precisa de uma chave gratuita de leitura do Hugging Face. Nenhuma mudança no jogo.

## 0.7.1 — 13/11/2026 — Plano do estilo de animação 3D

- Registrado em `docs/planos/PROXIMOS-PASSOS-3D.md` o plano para deixar personagens e interface no estilo de filme de animação 3D, pelo caminho gratuito (imagens de referência, TRELLIS, Blender), com as decisões pendentes. Nenhuma mudança no jogo.

## 0.7.0 — 12/11/2026 — Personagem 3D reconstruído (modelo GLB)

- **Etapas 1 e 2:** diagnóstico do personagem anterior e escolha da tecnologia (`docs/auditorias/AUDITORIA-v0.7.md`).
- **Modelo principal:** pipeline reprodutível no Blender (`tools/personagem/`), com recursos CC0 do MakeHuman.
  - Corpo humano contínuo, com targets de sexo, idade, musculatura e proporções.
  - Esqueleto de 163 ossos (com rig facial) e pesos.
  - Olhos, sobrancelhas, cílios, dentes e língua.
  - 7 cabelos texturizados e textura de pele real.
  - Estruturas masculina e feminina.
- **Roupas:**
  - Túnica, com saia longa e curta drapeada por **simulação de tecido**.
  - Mantos (padrão, longo, xale, capuz), também simulados.
  - Cintos de couro, corda e faixa; sandálias simples e de tiras; botas.
  - Barba curta e cheia; lenço.
  - Bolsa, odre e colar.
  - Cajado, pergaminho, lamparina, cesto e coroa de folhas, presos aos ossos.
- **Animações:** Idle, Walk, Run, Victory, Greeting e Discovery. **Expressões:** Piscar, Sorriso, Surpresa e Alegria.
- **No jogo** (`src/character3d/heroi.ts`):
  - Cada peça é ligada ou desligada conforme a aparência salva.
  - Cores e tingimentos por item; cabelo, barba e sobrancelhas tingidos no shader.
  - Listras e barras bordadas desenhadas no shader.
  - Mão fechada ao segurar objetos; piscar automático; expressões combinadas com as animações.
  - O mesmo modelo aparece ao vivo e como imagem (miniaturas) em todas as telas.
- **Criador reformulado:**
  - 9 categorias: Rosto, Cabelo, Cor do cabelo, Barba, Túnica, Manto, Cinto, Sandálias e Acessórios.
  - Cada opção mostra uma prévia no próprio personagem.
  - Botões Confirmar, Cancelar, Restaurar aparência anterior, Remover acessórios e Voltar à aparência padrão.
- **Desempenho:**
  - Compressão meshopt e texturas WebP (cerca de 4,8 MB por corpo, carregado sob demanda).
  - Materiais simplificados para compilar rápido; compilação assíncrona de shaders quando o navegador permite.
  - A renderização por software é detectada e usa a qualidade leve, limitada a 30 quadros por segundo.
  - A recompensa usa imagem do modelo em vez de um segundo visualizador ao vivo.
- **Testes:** 115 automatizados (2 novos: correspondência item → peça do modelo; o GLB publicado contém peças, animações e expressões). Auditoria no navegador com o GLB, em celular e computador.

## 0.6.0 — 12/11/2026 — Acabamento do personagem e lacunas do pedido

- **Cabelo:** centenas de mechas afinando até a ponta, saindo do redemoinho (ou da risca) até a linha do cabelo, que agora é irregular. Mechas soltas nos cabelos longos; cachos em espiral; com manto, o cabelo longo fica por dentro.
- **Rosto:**
  - Lábios com volume e cor que acompanha o tom de pele.
  - Vinco da pálpebra e abertura dos olhos amendoada.
  - Branco dos olhos com sombra e íris maior.
  - Sobrancelhas fio a fio.
  - Barba cheia com mechas e borda suave.
- **Pele e tecidos:** brilho de pele que imita a luz atravessando a pele; sombra nas reentrâncias das dobras da túnica e do manto; gola enrolada; luz principal mais lateral, para dar volume ao rosto.
- **Lacunas do pedido:**
  - Boas-vindas com o personagem do jogador acenando.
  - **Contexto histórico** nas fichas de personagens (eventos da linha do tempo, com o tipo de datação).
  - Partículas discretas no acerto e tremor no erro.
  - Transição suave entre telas. Tudo respeita "reduzir animações".
- 2 testes novos (113 no total).

## 0.5.0 — 11/11/2026 — Personagem 3D

- **Etapa 1:** auditoria e decisão técnica em `docs/auditorias/AUDITORIA-v0.5.md` (Three.js puro, modelo construído no código, sem arquivos de terceiros).
- **Etapa 2 — personagem 3D:**
  - Cabeça esculpida com nariz, lábios, maçãs do rosto e queixo; olhos com íris, pálpebras que piscam e cílios.
  - Sobrancelhas, orelhas e três expressões.
  - 7 estilos de cabelo com volume e mechas (cachos, coque, trança e cortina de fios); barba curta ou cheia.
  - Mãos com cinco dedos e pés com dedos.
  - Túnica com dobras e trama, mangas largas, mantos (com capuz e xale), cintos, sandálias e botas.
  - Todos os acessórios do jogo em 3D.
  - Iluminação de três pontos e sombras.
  - Animações: espera, caminhada, comemoração, descoberta, saudação e piscar.
- **Etapa 3 — integração:**
  - Ao vivo na Home, no guarda-roupa (rotação 360°, zoom e vistas), na chegada (entra caminhando e acena), na recompensa e no resultado.
  - Como imagem do mesmo modelo nos mapas, no topo, nos cartões, nas fases, nas conquistas e no perfil.
- **Novas opções:**
  - Estrutura do corpo, barba e 8 tingimentos naturais para túnica e manto.
  - Qualidade gráfica (Automática, Alta, Leve e 2D).
- **Desempenho:**
  - Three.js num pacote separado, carregado só quando o personagem aparece.
  - Um renderizador compartilhado e cache para as miniaturas.
  - Cache de geometrias.
  - A animação pausa fora da tela.
- **Compatibilidade:** perfis antigos continuam iguais (corpo e barba são deduzidos da base e do rosto).
- 3 testes novos (111 no total); auditoria no navegador com WebGL.

## 0.4.0 — 11/11/2026 — Personagem, mapas e progressão

- **Etapas 2 a 5:**
  - **Home em cena** com o personagem em corpo inteiro, nível, XP, progresso geral e os textos dos dois modos.
  - **Modo Quiz** (antigo Modo Livre):
    - Mapa próprio com 4 regiões e 24 desafios, trilha de pedras, estandartes e escudos.
    - Tela de introdução de cada desafio, com bônus de primeira conclusão.
    - O antigo hub virou "Treino livre"; endereços `#/livre` redirecionam.
  - **Tela de recompensa de item** (Equipar / Guardar para depois / Guardar todos), em Home, resultado e mapas.
  - **Estatísticas** (`#/estatisticas`).
  - Biblioteca com **Acontecimentos** e **Temas**.
  - Revisão com **personagens para revisar** e livros com baixo desempenho.
  - Ranking com o mapa do Quiz e aba "Multiplayer (futuro)".
- **Etapa 6:** 15 testes novos (108 no total) e auditoria de consistência da aparência no navegador, inclusive após recarregar.
- **Etapa 0:** auditoria e plano em `docs/planos/PLANO-v0.4.md`.
- **Entrada em 5 passos:** boas-vindas → identificação (nome ou apelido e faixa etária) → escolha do personagem (8 bases diversas) → personalização com prévia em corpo inteiro → chegada ao universo Bible Quest.
- **Personagem único e centralizado:**
  - Aparência (`CharacterAppearance`) com base, pele, rosto, estilo e cor de cabelo e itens equipados (túnica, manto, calçado, cinto e acessórios).
  - Um só renderizador SVG por camadas (`Character`), usado em todas as telas via `PlayerCharacter`.
- **Guarda-roupa** (`/guarda-roupa`): 36 itens de época; itens bloqueados mostram o requisito (nível, estrelas, conquista, livro concluído, baú, região do Quiz). Também é possível descartar alterações e restaurar a aparência anterior.
- **Migração:** personagens da v0.3 são convertidos automaticamente e nenhum progresso é perdido.

## 0.3.0 — 11/11/2026 — A aventura

- **Personagem do jogador:**
  - Aventureiro em SVG por camadas, com 4 estilos, 6 tons de pele, 6 cabelos, 6 cores de cabelo, 4 vestimentas, 6 cores e 5 acessórios.
  - Animações de respiração e caminhada.
  - Obrigatório antes da jornada e editável sem perder progresso.
  - Aparece no mapa, no painel, nas fases, nas cenas e no resultado.
- **Mapa de fases:**
  - Caminho sinuoso por mundo, com cenário desenhado, fases numeradas, estrelas, fase atual em destaque e fases bloqueadas com aviso.
  - O avatar caminha até a nova fase, com animação de desbloqueio.
  - Baús de recompensa finitos, abertura animada dos mundos e navegação entre os 10 mundos.
- **Gênesis em 20 fases** com 5 a 10 perguntas cada: entraram "Noé, um homem justo", "A promessa de Deus" e "Jacó e sua família"; "Moriá" foi unida a "Isaque" e "Os sonhos de Faraó" a "José no Egito". O progresso salvo é migrado.
- **Fases:**
  - Nova tela da fase.
  - Cena narrativa em quadros, com os personagens bíblicos entrando em cena.
  - Novas estrelas: 1 ao concluir, 2 com 70%, 3 com 90%. As fases não têm mais vidas.
  - Resultado com recompensas e os botões "Continuar a jornada" e "Revisar conteúdo".
- **Perguntas:** 19 novas (197 no total), incluindo perguntas com pintura e o novo exercício "Relacione".
- **Biblioteca Bíblica:** 35 personagens, 19 lugares, 66 livros e linha do tempo com 22 marcos e tipo de datação.
- **Revisão inteligente:** histórico de erros, assuntos fracos e dominados, desempenho por livro, evolução e sessões de revisão.
- **Modo Livre:** 10 modalidades (novas: por personagem, por tema e por dificuldade), 4 níveis, escolha da quantidade de perguntas e Especialista com cronômetro.
- **Rankings:** 5 categorias, só com recordes locais reais. O ranking de exemplo foi removido.
- **Conquistas:** 7 novas (26 no total), como Conhecedor das Escrituras, Memória bíblica, Persistência, Desafiante, Tesouro no caminho e Colecionador de histórias.
- Painel inicial redesenhado com o personagem em destaque.
- 93 testes automatizados.

## 0.2.0 — 11/11/2026 — Dois modos de jogo

- **Modo História:**
  - Cânon de 66 livros com mapa por testamento e grupo.
  - Progressão Testamento → Livro → Experiência, começando em Gênesis.
  - Gênesis reorganizado em 19 experiências, 6 delas novas: o homem e a mulher, o Éden, Caim e Abel, a corrupção da humanidade, Babel, Jacó e Esaú.
  - Êxodo com 4 experiências.
  - 7 etapas por experiência (com a nova etapa "Aprendizado").
  - Porcentagens por livro, testamento e jornada; continuar de onde parou; medalhas por livro.
- **Modo Livre:**
  - 7 modalidades, com pistas progressivas em "Quem sou eu?" e cronômetro com bônus de velocidade em "Contra o tempo".
  - 34 novas perguntas de toda a Bíblia.
- **Multiplayer** movido para o Modo Livre, com status de servidor, cronômetro por pergunta, vencedor e ranking da partida (demonstração).
- **Desafio diário:** registro dos desafios, proteção contra relógio retroativo e contrato `DailyService` para validação futura no servidor.
- **Progressão única entre os modos**, com regras contra acúmulo infinito de XP:
  - a repetição só rende pela melhora;
  - limite diário de 300 XP de prática.
- **Painel administrativo:** 8 seções, com editor local de perguntas e de rascunhos de experiências e importação e exportação em JSON.
- **Correções:**
  - O desafio de memória agora tolera um erro por par. O limite antigo (2 erros para 4 pares) reprovava 13% das partidas jogadas com memória perfeita.
  - Ao trocar de modalidade diretamente, a partida anterior não continua mais.
- **Migração automática** do progresso salvo na v0.1, e endereços antigos (`#/mapa`, `#/jornada/...`) redirecionam para o Modo História.
- 7 novas obras em domínio público (Bruegel, Tissot, David Roberts, John Martin). 72 testes automatizados.

## 0.1.0 — 11/11/2026

- Primeira versão jogável: 5 jornadas, 20 capítulos e 113 perguntas em 7 modalidades.
- XP, níveis, estrelas, tentativas, medalhas, 14 conquistas, sequência diária, desafio diário, histórico e desbloqueio progressivo.
- Perfil local com exportação e exclusão de dados; camada de serviços pronta para trocar por Supabase.
- Ranking e multiplayer em modo demonstração; protótipo administrativo somente leitura.
- Acessibilidade: tamanho de texto, alto contraste, redução de animações, leitura em voz alta e atalhos de teclado.
- 22 obras de arte em domínio público, otimizadas em WebP.
- 46 testes automatizados; publicação automática no GitHub Pages via GitHub Actions.

---

© Kzann Tech. Bible Quest é um produto Kzann Tech.
